import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LORE_INTRO_SEEN_KEY,
  LoreIntroCutsceneModal,
} from '../components/ui/lobby/LoreIntroCutsceneModal';
import { LoreCodexModal } from '../components/ui/lobby/LoreCodexModal';

test('LoreIntroCutsceneModal renders empty when closed without violating hooks or SSR', () => {
  assert.equal(LORE_INTRO_SEEN_KEY, 'bibitopia_lore_intro_seen_v1');

  const closedHtml = renderToStaticMarkup(
    React.createElement(LoreIntroCutsceneModal, {
      open: false,
      onComplete: () => {},
    }),
  );
  assert.equal(closedHtml, '');
});

test('LoreIntroCutsceneModal renders all 4 scenes cleanly in SSR when open', () => {
  const scene0Html = renderToStaticMarkup(
    React.createElement(LoreIntroCutsceneModal, {
      open: true,
      initialScene: 0,
      onComplete: () => {},
    }),
  );
  assert.match(scene0Html, /role="dialog"/);
  assert.match(scene0Html, /O Farol de Altaluz/);
  assert.match(scene0Html, /Próximo/);
  assert.match(scene0Html, /Pular/);

  const scene1Html = renderToStaticMarkup(
    React.createElement(LoreIntroCutsceneModal, {
      open: true,
      initialScene: 1,
      onComplete: () => {},
    }),
  );
  assert.match(scene1Html, /A Emboscada dos Lajotas/);
  assert.match(scene1Html, /Lajota/);
  assert.match(scene1Html, /Bordão/);

  const scene2Html = renderToStaticMarkup(
    React.createElement(LoreIntroCutsceneModal, {
      open: true,
      initialScene: 2,
      onComplete: () => {},
    }),
  );
  assert.match(scene2Html, /O Chamado dos Guardiões/);
  assert.match(scene2Html, /Cipoalho/);
  assert.match(scene2Html, /Lamparim/);
  assert.match(scene2Html, /Marulhinho/);

  const scene3Html = renderToStaticMarkup(
    React.createElement(LoreIntroCutsceneModal, {
      open: true,
      initialScene: 3,
      onComplete: () => {},
    }),
  );
  assert.match(scene3Html, /Defenda Altaluz!/);
  assert.match(scene3Html, /Começar Jornada/);
});

test('LoreCodexModal renders Ver Intro replay button when onReplayIntro is provided', () => {
  const closedHtml = renderToStaticMarkup(
    React.createElement(LoreCodexModal, {
      open: false,
      onClose: () => {},
      onReplayIntro: () => {},
    }),
  );
  assert.equal(closedHtml, '');

  const openHtml = renderToStaticMarkup(
    React.createElement(LoreCodexModal, {
      open: true,
      onClose: () => {},
      onReplayIntro: () => {},
    }),
  );
  assert.match(openHtml, /Ver Intro/);
});
