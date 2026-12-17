import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

const url = new URL(location.href);
const lang = url.searchParams.get('lang');
if (lang === 'en' || lang === 'fr') {
  url.pathname = lang === 'en' ? '/en/' : '/';
  url.searchParams.delete('lang');
  location.replace(url);
} else {
  bootstrapApplication(App, appConfig).catch((err) => console.error(err));
}
