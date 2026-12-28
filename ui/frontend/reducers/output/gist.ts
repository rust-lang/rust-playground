import {
  Draft,
  PayloadAction,
  SerializedError,
  createAsyncThunk,
  createSlice,
} from '@reduxjs/toolkit';
import * as z from 'zod';

import { jsonGet, jsonPost, routes } from '../../api';
import { State as RootState } from '../../reducers';
import { baseUrlSelector, codeOrFilesSelector } from '../../selectors';
import { Channel, Code, Edition, FileView, Mode, PrimaryAction } from '../../types';
import { changeFileViewAutomatically } from '../configuration';

const sliceName = 'output/gist';

const initialState: State = {
  requestsInProgress: 0,
};

interface State {
  requestsInProgress: number;
  id?: string;
  url?: string;
  code?: Code;
  stdout?: string;
  stderr?: string;
  channel?: Channel;
  mode?: Mode;
  edition?: Edition;
  primaryAction?: PrimaryAction;
  error?: string;
}

interface SuccessProps {
  id: string;
  url: string;
  code: Code;
  stdout: string;
  stderr: string;
  channel: Channel;
  mode: Mode;
  edition: Edition;
  primaryAction: PrimaryAction;
}

type PerformGistLoadProps = Pick<
  SuccessProps,
  Exclude<keyof SuccessProps, 'url' | 'code' | 'stdout' | 'stderr'>
>;

const GistResponseBody = z.object({
  id: z.string(),
  url: z.string(),
  code: Code,
});
type GistResponseBody = z.infer<typeof GistResponseBody>;

export const performGistLoad = createAsyncThunk<
  SuccessProps,
  PerformGistLoadProps,
  { state: RootState }
>(
  `${sliceName}/load`,
  async ({ id, channel, mode, edition, primaryAction }, { getState, dispatch }) => {
    const state = getState();
    const baseUrl = baseUrlSelector(state);
    const gistUrl = new URL(routes.meta.gistLoad, baseUrl);
    const u = new URL(id, gistUrl);

    const d = await jsonGet(u);
    const gist = await GistResponseBody.parseAsync(d);

    const gistFileMode = typeof gist.code === 'string' ? FileView.Single : FileView.Multiple;
    dispatch(changeFileViewAutomatically(gistFileMode));

    return { ...gist, channel, mode, edition, primaryAction, stdout: '', stderr: '' };
  },
);

export const performGistSave = createAsyncThunk<SuccessProps, void, { state: RootState }>(
  `${sliceName}/save`,
  async (_arg, { getState }) => {
    const state = getState();
    const code = codeOrFilesSelector(state);
    const {
      configuration: { channel, mode, edition, primaryAction },
      output: {
        execute: { stdout = '', stderr = '' },
      },
    } = state;

    const d = await jsonPost(routes.meta.gistSave, { code });
    const gist = await GistResponseBody.parseAsync(d);
    return { ...gist, code, stdout, stderr, channel, mode, edition, primaryAction };
  },
);

const pending = (state: Draft<State>) => {
  delete state.error;
  state.requestsInProgress += 1;
};

const fulfilled = (state: Draft<State>, action: PayloadAction<SuccessProps>) => {
  state.requestsInProgress -= 1;
  Object.assign(state, action.payload);
};

const rejected = (
  state: Draft<State>,
  action: PayloadAction<unknown, string, unknown, SerializedError>,
) => {
  state.requestsInProgress -= 1;
  state.error = action.error.message;
};

const slice = createSlice({
  name: sliceName,
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(performGistLoad.pending, pending)
      .addCase(performGistLoad.fulfilled, fulfilled)
      .addCase(performGistLoad.rejected, rejected)
      .addCase(performGistSave.pending, pending)
      .addCase(performGistSave.fulfilled, fulfilled)
      .addCase(performGistSave.rejected, rejected);
  },
});

export default slice.reducer;
