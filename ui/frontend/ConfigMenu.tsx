/* global ACE_KEYBINDINGS:false, ACE_THEMES:false */
import React from 'react';

import { Either as EitherConfig, Select as SelectConfig } from './ConfigElement';
import MenuAside from './MenuAside';
import MenuGroup from './MenuGroup';
import SimpleButtonMenuItem from './SimpleButtonMenuItem';
import { preserveContentAndChangeFileView } from './actions';
import { useAppDispatch, useAppSelector } from './hooks';
import * as client from './reducers/client';
import * as config from './reducers/configuration';
import * as selectors from './selectors';
import {
  AssemblyFlavor,
  DemangleAssembly,
  Editor,
  FileView,
  Orientation,
  PairCharacters,
  ProcessAssembly,
  Theme,
} from './types';

const MONACO_THEMES = ['vs', 'vs-dark', 'vscode-dark-plus'];

const MultifileAside = () => (
  <MenuAside>
    All files will be prefixed with their name and concatenated if <code>Single</code> is selected.
  </MenuAside>
);

const MultifileConfig: React.FC = () => {
  'use memo';

  const allowMultipleFiles = useAppSelector(selectors.allowMultipleFiles);
  const fileView = useAppSelector((state) => state.configuration.fileView);

  const dispatch = useAppDispatch();

  if (!allowMultipleFiles) {
    return null;
  }

  const aside = fileView === FileView.Multiple ? <MultifileAside /> : undefined;

  return (
    <EitherConfig
      id="editor-file-view"
      aside={aside}
      name="Edit files"
      a={FileView.Single}
      b={FileView.Multiple}
      value={fileView}
      onChange={(v) => dispatch(preserveContentAndChangeFileView(v))}
    />
  );
};

const ConfigMenu: React.FC = () => {
  'use memo';

  const keybinding = useAppSelector((state) => state.configuration.ace.keybinding);
  const aceTheme = useAppSelector((state) => state.configuration.ace.theme);
  const monacoTheme = useAppSelector((state) => state.configuration.monaco.theme);
  const theme = useAppSelector((state) => state.configuration.theme);
  const orientation = useAppSelector((state) => state.configuration.orientation);
  const editorStyle = useAppSelector((state) => state.configuration.editor);
  const pairCharacters = useAppSelector((state) => state.configuration.ace.pairCharacters);
  const assemblyFlavor = useAppSelector((state) => state.configuration.assemblyFlavor);
  const demangleAssembly = useAppSelector((state) => state.configuration.demangleAssembly);
  const processAssembly = useAppSelector((state) => state.configuration.processAssembly);

  const dispatch = useAppDispatch();

  return (
    <>
      <MenuGroup title="Editor">
        <MultifileConfig />
        <SelectConfig
          name="Editor"
          value={editorStyle}
          options={[Editor.Simple, Editor.Ace, Editor.Monaco].map((k) => [k, k])}
          onChange={(e) => dispatch(config.changeEditor(e))}
        />
        {editorStyle === Editor.Ace && (
          <>
            <SelectConfig
              name="Keybinding"
              value={keybinding}
              options={ACE_KEYBINDINGS.map((k) => [k, k])}
              onChange={(k) => dispatch(config.changeKeybinding(k))}
            />

            <SelectConfig
              name="Theme"
              value={aceTheme}
              options={ACE_THEMES.map((t) => [t, t])}
              onChange={(t) => dispatch(config.changeAceTheme(t))}
            />

            <EitherConfig
              id="editor-pair-characters"
              name="Pair Characters"
              a={PairCharacters.Enabled}
              b={PairCharacters.Disabled}
              value={pairCharacters}
              onChange={(p) => dispatch(config.changePairCharacters(p))}
            />
          </>
        )}
        {editorStyle === Editor.Monaco && (
          <>
            <SelectConfig
              name="Theme"
              value={monacoTheme}
              options={MONACO_THEMES.map((t) => [t, t])}
              onChange={(t) => dispatch(config.changeMonacoTheme(t))}
            />
          </>
        )}
      </MenuGroup>

      <MenuGroup title="UI">
        <SelectConfig
          name="Theme"
          value={theme}
          options={[
            [Theme.System, 'System'],
            [Theme.Light, 'Light'],
            [Theme.Dark, 'Dark'],
          ]}
          onChange={(t) => dispatch(config.changeTheme(t))}
        />

        <SelectConfig
          name="Orientation"
          value={orientation}
          options={[
            [Orientation.Automatic, 'Automatic'],
            [Orientation.Horizontal, 'Horizontal'],
            [Orientation.Vertical, 'Vertical'],
          ]}
          onChange={(o) => dispatch(config.changeOrientation(o))}
        />
      </MenuGroup>

      <MenuGroup title="Assembly">
        <EitherConfig
          id="assembly-flavor"
          name="Flavor"
          a={AssemblyFlavor.Att}
          b={AssemblyFlavor.Intel}
          aLabel="AT&T"
          bLabel="Intel"
          value={assemblyFlavor}
          onChange={(a) => dispatch(config.changeAssemblyFlavor(a))}
        />

        <EitherConfig
          id="assembly-symbols"
          name="Symbol Demangling"
          a={DemangleAssembly.Demangle}
          b={DemangleAssembly.Mangle}
          aLabel="On"
          bLabel="Off"
          value={demangleAssembly}
          onChange={(d) => dispatch(config.changeDemangleAssembly(d))}
        />

        <EitherConfig
          id="assembly-view"
          name="Name Filtering"
          a={ProcessAssembly.Filter}
          b={ProcessAssembly.Raw}
          aLabel="On"
          bLabel="Off"
          value={processAssembly}
          onChange={(p) => dispatch(config.changeProcessAssembly(p))}
        />
      </MenuGroup>

      <MenuGroup title="Reset">
        <SimpleButtonMenuItem onClick={() => dispatch(client.showConfigReset())}>
          Reset all code and configuration to default values
        </SimpleButtonMenuItem>
      </MenuGroup>
    </>
  );
};

export default ConfigMenu;
