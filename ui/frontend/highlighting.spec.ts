import Prism from 'prismjs';

import { configureRustErrors } from './highlighting';
import { Channel, makePosition } from './types';

interface FakeSelection {
  isCollapsed: boolean;
}

interface FakeClickEvent {
  altKey: boolean;
  button: number;
  ctrlKey: boolean;
  readonly defaultPrevented: boolean;
  detail: number;
  metaKey: boolean;
  preventDefault: () => void;
  shiftKey: boolean;
}

class FakeAnchorElement {
  dataset: Record<string, string | undefined>;
  onclick: ((e: FakeClickEvent) => void) | null = null;
  ownerDocument: { getSelection: () => FakeSelection | null };

  constructor(
    dataset: Record<string, string | undefined>,
    getSelection: () => FakeSelection | null,
  ) {
    this.dataset = dataset;
    this.ownerDocument = { getSelection };
  }
}

interface ClickEventOptions {
  altKey?: boolean;
  button?: number;
  ctrlKey?: boolean;
  defaultPrevented?: boolean;
  detail?: number;
  metaKey?: boolean;
  shiftKey?: boolean;
}

function createClickEvent(options: ClickEventOptions = {}) {
  let defaultPrevented = options.defaultPrevented ?? false;
  const preventDefault = rstest.fn(() => {
    defaultPrevented = true;
  });

  const event: FakeClickEvent = {
    altKey: options.altKey ?? false,
    button: options.button ?? 0,
    ctrlKey: options.ctrlKey ?? false,
    get defaultPrevented() {
      return defaultPrevented;
    },
    detail: options.detail ?? 1,
    metaKey: options.metaKey ?? false,
    preventDefault,
    shiftKey: options.shiftKey ?? false,
  };

  return {
    event,
    preventDefault,
  };
}

function createCallbacks() {
  return {
    enableFeatureGate: rstest.fn(),
    getChannel: () => Channel.Nightly,
    getMultifile: () => false,
    activateFile: rstest.fn(),
    gotoPosition: rstest.fn(),
    selectText: rstest.fn(),
    addImport: rstest.fn(),
    reExecuteWithBacktrace: rstest.fn(),
  };
}

function runAfterHighlight(linksBySelector: Record<string, FakeAnchorElement[]>) {
  // Minimal Element stub for the Node test environment
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const element = {
    querySelectorAll: (selector: string) => linksBySelector[selector] ?? [],
  } as unknown as Element;

  Prism.hooks.run('after-highlight', {
    code: '',
    element,
    grammar: Prism.languages.rust_errors,
    highlightedCode: '',
    language: 'rust_errors',
  });
}

describe('suggestion and error link click handling', () => {
  beforeEach(() => {
    Prism.hooks.all['wrap'] = [];
    Prism.hooks.all['after-highlight'] = [];
    rstest.stubGlobal('HTMLAnchorElement', FakeAnchorElement);
  });

  afterEach(() => {
    Prism.hooks.all['wrap'] = [];
    Prism.hooks.all['after-highlight'] = [];
    rstest.unstubAllGlobals();
  });

  test('plain left-click activates a feature gate suggestion link', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => ({
      isCollapsed: true,
    }));
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent();
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).toHaveBeenCalledWith('cfg_relocation_model');
    expect(callbacks.gotoPosition).toHaveBeenCalledWith(makePosition(1, 1));
  });

  test('plain left-click activates when document selection is null', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => null);
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent();
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).toHaveBeenCalledWith('cfg_relocation_model');
    expect(callbacks.gotoPosition).toHaveBeenCalledWith(makePosition(1, 1));
  });

  test('keyboard Enter activation works even with an active selection elsewhere', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => ({
      isCollapsed: false,
    }));
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent({ detail: 0 });
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).toHaveBeenCalledWith('cfg_relocation_model');
    expect(callbacks.gotoPosition).toHaveBeenCalledWith(makePosition(1, 1));
  });

  test('Alt+drag text selection does not activate a feature gate link', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => ({
      isCollapsed: false,
    }));
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent({ altKey: true });
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).not.toHaveBeenCalled();
    expect(callbacks.gotoPosition).not.toHaveBeenCalled();
  });

  test('selecting text inside a link and releasing Alt before mouseup does not activate', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => ({
      isCollapsed: false,
    }));
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent({ detail: 1 });
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).not.toHaveBeenCalled();
    expect(callbacks.gotoPosition).not.toHaveBeenCalled();
  });

  test.each([
    { name: 'Alt+click', options: { altKey: true } },
    { name: 'Ctrl+click', options: { ctrlKey: true } },
    { name: 'Meta+click', options: { metaKey: true } },
    { name: 'Shift+click', options: { shiftKey: true } },
    { name: 'Alt+Enter', options: { altKey: true, detail: 0 } },
    { name: 'Ctrl+Enter', options: { ctrlKey: true, detail: 0 } },
    { name: 'Meta+Enter', options: { metaKey: true, detail: 0 } },
    { name: 'Shift+Enter', options: { shiftKey: true, detail: 0 } },
    { name: 'middle-click', options: { button: 1 } },
    { name: 'right-click', options: { button: 2 } },
    { name: 'already defaultPrevented click', options: { defaultPrevented: true } },
  ])('$name does not activate a feature gate link', ({ options }) => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    const link = new FakeAnchorElement({ featureGate: 'cfg_relocation_model' }, () => ({
      isCollapsed: true,
    }));
    runAfterHighlight({ '.feature-gate': [link] });

    const { event, preventDefault } = createClickEvent(options);
    link.onclick?.(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(callbacks.enableFeatureGate).not.toHaveBeenCalled();
    expect(callbacks.gotoPosition).not.toHaveBeenCalled();
  });

  test('all playground output link types respect modified clicks and active text selections', () => {
    const callbacks = createCallbacks();
    configureRustErrors(callbacks);

    let selectionCollapsed = true;
    const getSelection = () => ({ isCollapsed: selectionCollapsed });

    const locationLink = new FakeAnchorElement(
      { file: 'src/main.rs', line: '2', col: '5' },
      getSelection,
    );
    const importLink = new FakeAnchorElement(
      { suggestion: 'use std::num::NonZeroU128;' },
      getSelection,
    );
    const featureGateLink = new FakeAnchorElement(
      { featureGate: 'cfg_relocation_model' },
      getSelection,
    );
    const backtraceLink = new FakeAnchorElement({ backtraceEnable: 'true' }, getSelection);
    const mirLink = new FakeAnchorElement(
      { startLine: '4', startCol: '14', endLine: '4', endCol: '19' },
      getSelection,
    );

    runAfterHighlight({
      '.error-location, .backtrace-location': [locationLink],
      '.import-suggestion': [importLink],
      '.feature-gate': [featureGateLink],
      '.backtrace-enable': [backtraceLink],
      '.mir-source': [mirLink],
    });

    const allLinks = [locationLink, importLink, featureGateLink, backtraceLink, mirLink];

    // Alt+click should be ignored on every link type
    for (const link of allLinks) {
      const { event, preventDefault } = createClickEvent({ altKey: true });
      link.onclick?.(event);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }

    // Non-collapsed selection on mouse click should be ignored on every link type
    selectionCollapsed = false;
    for (const link of allLinks) {
      const { event, preventDefault } = createClickEvent({ detail: 1 });
      link.onclick?.(event);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }

    expect(callbacks.activateFile).not.toHaveBeenCalled();
    expect(callbacks.gotoPosition).not.toHaveBeenCalled();
    expect(callbacks.addImport).not.toHaveBeenCalled();
    expect(callbacks.enableFeatureGate).not.toHaveBeenCalled();
    expect(callbacks.reExecuteWithBacktrace).not.toHaveBeenCalled();
    expect(callbacks.selectText).not.toHaveBeenCalled();

    // Normal click with collapsed selection activates every link type
    selectionCollapsed = true;
    for (const link of allLinks) {
      const { event, preventDefault } = createClickEvent({ detail: 1 });
      link.onclick?.(event);
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }

    expect(callbacks.activateFile).toHaveBeenCalledWith('src/main.rs');
    expect(callbacks.gotoPosition).toHaveBeenCalledWith(makePosition('2', '5'));
    expect(callbacks.addImport).toHaveBeenCalledWith('use std::num::NonZeroU128;\n');
    expect(callbacks.enableFeatureGate).toHaveBeenCalledWith('cfg_relocation_model');
    expect(callbacks.gotoPosition).toHaveBeenCalledWith(makePosition(1, 1));
    expect(callbacks.reExecuteWithBacktrace).toHaveBeenCalledTimes(1);
    expect(callbacks.selectText).toHaveBeenCalledWith(
      makePosition('4', '14'),
      makePosition('4', '19'),
    );
  });
});
