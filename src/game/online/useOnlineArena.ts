import { useCallback, useEffect, useRef, useState } from 'react';
import type { OwnedUnit } from '../../types/game';
import {
  applyDeployTftUnit,
  applyMoveOrSwapTftUnit,
  applyRemoveTftUnit,
  applyUpgradeTftUnitStar,
  applyWeatherFlip,
  computeAiRivalAction,
  createInitialDuelState,
  generateRoomCode,
  startTftCombatPhase,
  stepTftCombatRound,
  type ArenaWeatherId,
  type DuelRoomState,
  type TftRow,
} from './onlineArenaConfig';

type WireMessage =
  | { type: 'hello'; senderId: string; playerName: string }
  | { type: 'welcome'; senderId: string; playerName: string; state: DuelRoomState }
  | {
      type: 'action_deploy';
      senderId: string;
      characterId: string;
      row: TftRow;
      slotIndex: 0 | 1 | 2;
      instanceId?: string;
    }
  | { type: 'action_remove'; senderId: string; slotId: string }
  | {
      type: 'action_swap';
      senderId: string;
      fromSlotId: string;
      toRow: TftRow;
      toSlotIndex: 0 | 1 | 2;
    }
  | { type: 'action_upgrade'; senderId: string; slotId: string }
  | { type: 'action_weather'; senderId: string; weather: ArenaWeatherId }
  | { type: 'action_start_combat'; senderId: string }
  | { type: 'sync_state'; senderId: string; state: DuelRoomState }
  | { type: 'rtc_offer'; senderId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc_answer'; senderId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc_ice'; senderId: string; candidate: RTCIceCandidateInit };

export interface UseOnlineArenaParams {
  captureCharges: number;
  ownedUnits: readonly OwnedUnit[];
  teamUnitIds?: readonly string[];
  playerName?: string;
}

export interface UseOnlineArenaResult {
  state: DuelRoomState;
  connectionLabel: string;
  error: string | null;
  startAiDuel: () => void;
  createRoom: () => string;
  joinRoom: (rawCode: string) => boolean;
  deployUnit: (
    characterId: string,
    row: TftRow,
    slotIndex: 0 | 1 | 2,
    instanceId?: string,
  ) => void;
  removeUnit: (slotId: string) => void;
  moveOrSwapUnit: (
    fromSlotId: string,
    toRow: TftRow,
    toSlotIndex: 0 | 1 | 2,
  ) => void;
  upgradeUnitStar: (slotId: string) => void;
  flipWeather: (weather: ArenaWeatherId) => void;
  startCombatNow: () => void;
  leaveDuel: () => void;
}

function mirrorStateForPeer(hostState: DuelRoomState): DuelRoomState {
  return {
    ...hostState,
    weatherOwner:
      hostState.weatherOwner === 'self'
        ? 'rival'
        : hostState.weatherOwner === 'rival'
          ? 'self'
          : 'neutral',
    winner:
      hostState.winner === 'self'
        ? 'rival'
        : hostState.winner === 'rival'
          ? 'self'
          : hostState.winner,
    self: { ...hostState.rival, id: 'self' },
    rival: { ...hostState.self, id: 'rival' },
  };
}

export function useOnlineArena({
  captureCharges,
  ownedUnits,
  teamUnitIds = [],
  playerName = 'Seu Farol',
}: UseOnlineArenaParams): UseOnlineArenaResult {
  const [state, setState] = useState<DuelRoomState>(() =>
    createInitialDuelState({
      mode: 'ai',
      playerName,
      captureCharges,
      ownedUnits,
      teamUnitIds,
    }),
  );
  // Start in lobby view until user picks AI, Create Room, or Join Room.
  const [isInLobby, setIsInLobby] = useState(true);
  const [connectionLabel, setConnectionLabel] = useState('Pronto para Duelo');
  const [error, setError] = useState<string | null>(null);

  const clientIdRef = useRef<string>(
    `peer-${Math.random().toString(36).slice(2, 10)}`,
  );
  const channelRef = useRef<BroadcastChannel | null>(null);
  const rtcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const stateRef = useRef<DuelRoomState>(state);
  stateRef.current = state;

  const cleanupTransport = useCallback(() => {
    if (dataChannelRef.current) {
      try {
        dataChannelRef.current.close();
      } catch {
        // Ignore close errors
      }
      dataChannelRef.current = null;
    }
    if (rtcRef.current) {
      try {
        rtcRef.current.close();
      } catch {
        // Ignore close errors
      }
      rtcRef.current = null;
    }
    if (channelRef.current) {
      try {
        channelRef.current.close();
      } catch {
        // Ignore close errors
      }
      channelRef.current = null;
    }
  }, []);

  const postWireMessage = useCallback((msg: WireMessage) => {
    const dc = dataChannelRef.current;
    if (dc && dc.readyState === 'open' && !msg.type.startsWith('rtc_')) {
      try {
        dc.send(JSON.stringify(msg));
        return;
      } catch {
        // Fallback to BroadcastChannel
      }
    }
    if (channelRef.current) {
      try {
        channelRef.current.postMessage(msg);
      } catch {
        // Ignore post errors
      }
    }
  }, []);

  const attachPeerChannel = useCallback(
    (roomCode: string, role: 'host' | 'join') => {
      cleanupTransport();
      if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
        setConnectionLabel('Modo local (sem BroadcastChannel)');
        return;
      }

      const channel = new BroadcastChannel(`bibitopia-arena-${roomCode}`);
      channelRef.current = channel;

      const handleWire = (msg: WireMessage) => {
        if (!msg || msg.senderId === clientIdRef.current) return;

        if (msg.type === 'hello' && role === 'host') {
          setConnectionLabel('Conectado via Sala P2P');
          setState((prev) => {
            const active: DuelRoomState = {
              ...prev,
              status: 'active',
              rival: { ...prev.rival, name: msg.playerName || 'Guardião Rival' },
              feed: [
                {
                  id: `join-${Date.now()}`,
                  tick: prev.tick,
                  actor: 'arena' as const,
                  text: `${msg.playerName || 'Guardião Rival'} entrou na sala ${roomCode}! Rodada 1 iniciada.`,
                  tone: 'success' as const,
                },
                ...prev.feed,
              ].slice(0, 14),
            };
            postWireMessage({
              type: 'welcome',
              senderId: clientIdRef.current,
              playerName,
              state: mirrorStateForPeer(active),
            });
            return active;
          });

          // Opportunistic WebRTC DataChannel upgrade
          if (typeof RTCPeerConnection !== 'undefined' && !rtcRef.current) {
            try {
              const pc = new RTCPeerConnection();
              rtcRef.current = pc;
              const dc = pc.createDataChannel('bibitopia-arena');
              dataChannelRef.current = dc;
              dc.onmessage = (ev) => {
                try {
                  handleWire(JSON.parse(String(ev.data)) as WireMessage);
                } catch {
                  // Ignore malformed packet
                }
              };
              dc.onopen = () => setConnectionLabel('Conectado via WebRTC P2P');
              pc.onicecandidate = (ev) => {
                if (ev.candidate) {
                  channel.postMessage({
                    type: 'rtc_ice',
                    senderId: clientIdRef.current,
                    candidate: ev.candidate.toJSON(),
                  } satisfies WireMessage);
                }
              };
              void pc
                .createOffer()
                .then((offer) => pc.setLocalDescription(offer).then(() => offer))
                .then((offer) => {
                  channel.postMessage({
                    type: 'rtc_offer',
                    senderId: clientIdRef.current,
                    sdp: offer,
                  } satisfies WireMessage);
                })
                .catch(() => {});
            } catch {
              // BroadcastChannel remains active
            }
          }
          return;
        }

        if (msg.type === 'welcome' && role === 'join') {
          setConnectionLabel('Conectado via Sala P2P');
          setState(msg.state);
          return;
        }

        if (msg.type === 'sync_state' && role === 'join') {
          setState(msg.state);
          return;
        }

        if (msg.type === 'action_deploy' && role === 'host') {
          setState((prev) =>
            applyDeployTftUnit(
              prev,
              'rival',
              msg.characterId,
              msg.row,
              msg.slotIndex,
              msg.instanceId,
            ),
          );
          return;
        }

        if (msg.type === 'action_remove' && role === 'host') {
          setState((prev) => applyRemoveTftUnit(prev, 'rival', msg.slotId));
          return;
        }

        if (msg.type === 'action_swap' && role === 'host') {
          setState((prev) =>
            applyMoveOrSwapTftUnit(
              prev,
              'rival',
              msg.fromSlotId,
              msg.toRow,
              msg.toSlotIndex,
            ),
          );
          return;
        }

        if (msg.type === 'action_upgrade' && role === 'host') {
          setState((prev) => applyUpgradeTftUnitStar(prev, 'rival', msg.slotId));
          return;
        }

        if (msg.type === 'action_weather' && role === 'host') {
          setState((prev) => applyWeatherFlip(prev, 'rival', msg.weather));
          return;
        }

        if (msg.type === 'action_start_combat' && role === 'host') {
          setState((prev) => startTftCombatPhase(prev));
          return;
        }

        if (
          msg.type === 'rtc_offer' &&
          role === 'join' &&
          typeof RTCPeerConnection !== 'undefined'
        ) {
          try {
            const pc = new RTCPeerConnection();
            rtcRef.current = pc;
            pc.ondatachannel = (ev) => {
              dataChannelRef.current = ev.channel;
              ev.channel.onmessage = (m) => {
                try {
                  handleWire(JSON.parse(String(m.data)) as WireMessage);
                } catch {
                  // Ignore malformed packet
                }
              };
              ev.channel.onopen = () => setConnectionLabel('Conectado via WebRTC P2P');
            };
            pc.onicecandidate = (ev) => {
              if (ev.candidate) {
                channel.postMessage({
                  type: 'rtc_ice',
                  senderId: clientIdRef.current,
                  candidate: ev.candidate.toJSON(),
                } satisfies WireMessage);
              }
            };
            void pc
              .setRemoteDescription(msg.sdp)
              .then(() => pc.createAnswer())
              .then((answer) => pc.setLocalDescription(answer).then(() => answer))
              .then((answer) => {
                channel.postMessage({
                  type: 'rtc_answer',
                  senderId: clientIdRef.current,
                  sdp: answer,
                } satisfies WireMessage);
              })
              .catch(() => {});
          } catch {
            // Ignore WebRTC setup failure; BroadcastChannel remains active
          }
          return;
        }

        if (msg.type === 'rtc_answer' && role === 'host' && rtcRef.current) {
          void rtcRef.current.setRemoteDescription(msg.sdp).catch(() => {});
          return;
        }

        if (msg.type === 'rtc_ice' && rtcRef.current) {
          void rtcRef.current.addIceCandidate(msg.candidate).catch(() => {});
        }
      };

      channel.onmessage = (ev) => handleWire(ev.data as WireMessage);

      if (role === 'join') {
        channel.postMessage({
          type: 'hello',
          senderId: clientIdRef.current,
          playerName,
        } satisfies WireMessage);
      }
    },
    [cleanupTransport, playerName, postWireMessage],
  );

  // Simulation loop (runs for AI mode and P2P Host)
  useEffect(() => {
    if (isInLobby) return;
    if (state.status !== 'active') return;
    if (state.mode === 'p2p_join') return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.status !== 'active') return prev;
        let next = stepTftCombatRound(prev, 1);
        if (next.mode === 'ai') {
          next = computeAiRivalAction(next);
        } else if (next.mode === 'p2p_host') {
          postWireMessage({
            type: 'sync_state',
            senderId: clientIdRef.current,
            state: mirrorStateForPeer(next),
          });
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isInLobby, state.status, state.mode, postWireMessage]);

  useEffect(() => () => cleanupTransport(), [cleanupTransport]);

  const startAiDuel = useCallback(() => {
    cleanupTransport();
    setError(null);
    setIsInLobby(false);
    setConnectionLabel('Duelo ao vivo vs Rival IA');
    setState(
      createInitialDuelState({
        mode: 'ai',
        playerName,
        captureCharges,
        ownedUnits,
        teamUnitIds,
      }),
    );
  }, [captureCharges, cleanupTransport, ownedUnits, playerName, teamUnitIds]);

  const createRoom = useCallback(() => {
    const code = generateRoomCode();
    setError(null);
    setIsInLobby(false);
    setConnectionLabel(`Sala ${code} · Aguardando rival`);
    setState(
      createInitialDuelState({
        roomCode: code,
        mode: 'p2p_host',
        playerName,
        captureCharges,
        ownedUnits,
        teamUnitIds,
      }),
    );
    attachPeerChannel(code, 'host');
    return code;
  }, [attachPeerChannel, captureCharges, ownedUnits, playerName, teamUnitIds]);

  const joinRoom = useCallback(
    (rawCode: string) => {
      const normalized = rawCode.trim().toUpperCase();
      if (normalized.length < 4) {
        setError('Informe um código de sala válido (ex.: ALT-4K9P).');
        return false;
      }
      setError(null);
      setIsInLobby(false);
      setConnectionLabel(`Conectando à sala ${normalized}...`);
      setState(
        createInitialDuelState({
          roomCode: normalized,
          mode: 'p2p_join',
          playerName,
          captureCharges,
          ownedUnits,
          teamUnitIds,
        }),
      );
      attachPeerChannel(normalized, 'join');
      return true;
    },
    [attachPeerChannel, captureCharges, ownedUnits, playerName, teamUnitIds],
  );

  const deployUnit = useCallback(
    (
      characterId: string,
      row: TftRow,
      slotIndex: 0 | 1 | 2,
      instanceId?: string,
    ) => {
      if (stateRef.current.mode === 'p2p_join') {
        postWireMessage({
          type: 'action_deploy',
          senderId: clientIdRef.current,
          characterId,
          row,
          slotIndex,
          instanceId,
        });
        return;
      }
      setState((prev) =>
        applyDeployTftUnit(prev, 'self', characterId, row, slotIndex, instanceId),
      );
    },
    [postWireMessage],
  );

  const removeUnit = useCallback(
    (slotId: string) => {
      if (stateRef.current.mode === 'p2p_join') {
        postWireMessage({
          type: 'action_remove',
          senderId: clientIdRef.current,
          slotId,
        });
        return;
      }
      setState((prev) => applyRemoveTftUnit(prev, 'self', slotId));
    },
    [postWireMessage],
  );

  const moveOrSwapUnit = useCallback(
    (fromSlotId: string, toRow: TftRow, toSlotIndex: 0 | 1 | 2) => {
      if (stateRef.current.mode === 'p2p_join') {
        postWireMessage({
          type: 'action_swap',
          senderId: clientIdRef.current,
          fromSlotId,
          toRow,
          toSlotIndex,
        });
        return;
      }
      setState((prev) =>
        applyMoveOrSwapTftUnit(prev, 'self', fromSlotId, toRow, toSlotIndex),
      );
    },
    [postWireMessage],
  );

  const upgradeUnitStar = useCallback(
    (slotId: string) => {
      if (stateRef.current.mode === 'p2p_join') {
        postWireMessage({
          type: 'action_upgrade',
          senderId: clientIdRef.current,
          slotId,
        });
        return;
      }
      setState((prev) => applyUpgradeTftUnitStar(prev, 'self', slotId));
    },
    [postWireMessage],
  );

  const flipWeather = useCallback(
    (weather: ArenaWeatherId) => {
      if (stateRef.current.mode === 'p2p_join') {
        postWireMessage({
          type: 'action_weather',
          senderId: clientIdRef.current,
          weather,
        });
        return;
      }
      setState((prev) => applyWeatherFlip(prev, 'self', weather));
    },
    [postWireMessage],
  );

  const startCombatNow = useCallback(() => {
    if (stateRef.current.mode === 'p2p_join') {
      postWireMessage({
        type: 'action_start_combat',
        senderId: clientIdRef.current,
      });
      return;
    }
    setState((prev) => startTftCombatPhase(prev));
  }, [postWireMessage]);

  const leaveDuel = useCallback(() => {
    cleanupTransport();
    setError(null);
    setIsInLobby(true);
    setConnectionLabel('Pronto para TFT');
    setState({
      ...createInitialDuelState({
        mode: 'ai',
        playerName,
        captureCharges,
        ownedUnits,
        teamUnitIds,
      }),
      status: 'lobby',
    });
  }, [captureCharges, cleanupTransport, ownedUnits, playerName, teamUnitIds]);

  const effectiveState: DuelRoomState = isInLobby
    ? { ...state, status: 'lobby' }
    : state;

  return {
    state: effectiveState,
    connectionLabel,
    error,
    startAiDuel,
    createRoom,
    joinRoom,
    deployUnit,
    removeUnit,
    moveOrSwapUnit,
    upgradeUnitStar,
    flipWeather,
    startCombatNow,
    leaveDuel,
  };
}
