import { render } from 'preact';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/montserrat/latin-500.css';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/montserrat/latin-700.css';
import './styles.css';
import { initTheme } from './state/theme';
import { initCourtStyle } from './state/courtStyle';
import { App } from './App';
import { initSession } from './state/session';
import { initNameMode } from './state/names';
import { lockPortraitOnPhone, markTabletScreen } from './state/orientation';

lockPortraitOnPhone(screen as unknown as Parameters<typeof lockPortraitOnPhone>[0]);
markTabletScreen(screen, document.documentElement);

Promise.all([initSession(), initTheme(), initNameMode(), initCourtStyle()]).finally(() => {
  render(<App />, document.getElementById('app')!);
});
