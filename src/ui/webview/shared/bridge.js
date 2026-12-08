import { sessionBridge } from '../runtime/bridge.ts';

export const { post, onMessage, loadUiState, saveUiState, readBootData } = sessionBridge;