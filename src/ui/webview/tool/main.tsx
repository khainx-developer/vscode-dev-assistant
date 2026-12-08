import { render } from 'preact';
import './tool.css';
import { ToolApp } from './ToolApp';

const app = document.getElementById('app');
if (app) {
  render(<ToolApp />, app);
}