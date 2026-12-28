import { editCode, indexPageLoad } from '../actions';
import { changeFileView } from '../reducers/configuration';
import { featureFlagsForceEnableAll } from '../reducers/featureFlags';
import { activateFile, createFile, deleteFile, renameFile } from '../reducers/files';
import { override } from '../reducers/globalConfiguration';
import { performGistLoad } from '../reducers/output/gist';
import { reduceAll } from '../testReducer';
import {
  Channel,
  Code,
  Edition,
  Mode,
  PrimaryAction,
  PrimaryActionAuto,
  PrimaryActionCore,
} from '../types';
import { codeUrlSelector, permalinkSelector, textChangedSinceShareSelector } from './gist';

const gistLoad = (code: Code, primaryAction: PrimaryAction = PrimaryActionAuto.Auto) => {
  const arg = {
    id: 'id',
    url: 'url',
    code,
    stdout: 'stdout',
    stderr: 'stderr',
    channel: Channel.Stable,
    mode: Mode.Debug,
    edition: Edition.Rust2018,
    primaryAction,
  };
  return performGistLoad.fulfilled(arg, 'request-id', arg);
};

describe('sharing the primary action', () => {
  const setBaseUrl = override(JSON.stringify({ baseUrl: 'https://play.rust-lang.org/' }));

  test('includes the selected action in both share links', () => {
    const state = reduceAll([setBaseUrl, gistLoad('code', PrimaryActionCore.Mir)]);
    expect(new URL(permalinkSelector(state)).searchParams.get('action')).toBe('mir');
    expect(new URL(codeUrlSelector(state)).searchParams.get('action')).toBe('mir');
  });

  test('automatic mode does not need an action parameter', () => {
    const state = reduceAll([setBaseUrl, gistLoad('code')]);
    expect(new URL(permalinkSelector(state)).searchParams.has('action')).toBe(false);
  });

  test('loads a selected action and resets to automatic for old or invalid links', () => {
    const selected = reduceAll([indexPageLoad({ code: 'code', action: 'llvm-ir' })]);
    expect(selected.configuration.primaryAction).toBe(PrimaryActionCore.LlvmIr);
    const old = reduceAll([indexPageLoad({ action: 'mir' }), indexPageLoad({ code: 'code' })]);
    expect(old.configuration.primaryAction).toBe(PrimaryActionAuto.Auto);
    const invalid = reduceAll([
      indexPageLoad({ action: 'mir' }),
      indexPageLoad({ action: 'invalid' }),
    ]);
    expect(invalid.configuration.primaryAction).toBe(PrimaryActionAuto.Auto);
  });
});

describe('checking if the code has changed since it was shared', () => {
  describe('string code, string gist', () => {
    test('unchanged', () => {
      const state = reduceAll([changeFileView('single'), gistLoad('code'), editCode('code')]);

      expect(textChangedSinceShareSelector(state)).toBe(false);
    });

    test('changed', () => {
      const state = reduceAll([
        changeFileView('single'),
        gistLoad('gist code'),
        editCode('editor code'),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(true);
    });
  });

  describe('array code, array gist', () => {
    test('unchanged', () => {
      const state = reduceAll([
        featureFlagsForceEnableAll(),
        changeFileView('multiple'),
        gistLoad([
          { name: 'file1', content: 'file1content' },
          { name: 'file2', content: 'file2content' },
        ]),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(false);
    });

    test('changed content', () => {
      const state = reduceAll([
        featureFlagsForceEnableAll(),
        changeFileView('multiple'),
        gistLoad([
          { name: 'file1', content: 'file1content' },
          { name: 'file2', content: 'file2content gist' },
        ]),
        activateFile('file2'),
        editCode('file2content editor'),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(true);
    });

    test('changed filename', () => {
      const state = reduceAll([
        featureFlagsForceEnableAll(),
        changeFileView('multiple'),
        gistLoad([
          { name: 'file1', content: 'file1content' },
          { name: 'file2', content: 'file2content' },
        ]),
        renameFile({ from: 'file2', to: 'file3' }),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(true);
    });

    test('added file', () => {
      const state = reduceAll([
        featureFlagsForceEnableAll(),
        changeFileView('multiple'),
        gistLoad([{ name: 'file1', content: 'file1content' }]),
        createFile('file2'),
        editCode('file2content'),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(true);
    });

    test('removed file', () => {
      const state = reduceAll([
        featureFlagsForceEnableAll(),
        changeFileView('multiple'),
        gistLoad([
          { name: 'file1', content: 'file1content' },
          { name: 'file2', content: 'file2content' },
        ]),
        deleteFile('file2'),
      ]);

      expect(textChangedSinceShareSelector(state)).toBe(true);
    });
  });
});
