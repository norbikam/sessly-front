import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { HTMLAttributes, ReactNode } from 'react';
import { WEB_CSS } from '../components/web/webCss';

const CHROME_CSS = readFileSync(join(process.cwd(), 'web-landing/chrome.css'), 'utf8');

type DocumentContext = {
  htmlAttributes?: HTMLAttributes<HTMLHtmlElement>;
  bodyAttributes?: HTMLAttributes<HTMLBodyElement>;
  headNodes?: ReactNode;
  bodyNodes?: ReactNode;
};

/**
 * Static HTML for every Expo page. The navbar is plain HTML styled by
 * chrome.css. Those rules used to be inserted from a client effect, so the
 * first paint showed an unstyled row in the corner until JavaScript ran.
 * The react-native-web sheet and the Expo scripts stay in headNodes/bodyNodes.
 */
export default function Root({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext() as DocumentContext;
  return (
    <html {...htmlAttributes} lang="pl">
      <head>
        <style dangerouslySetInnerHTML={{ __html: 'html.sessly-i18n-pending body{visibility:hidden}' }} />
        <script dangerouslySetInnerHTML={{ __html: "try{var l=localStorage.getItem('sessly_language');if(l==='en'||l==='de'){document.documentElement.lang=l;document.documentElement.classList.add('sessly-i18n-pending');}setTimeout(function(){document.documentElement.classList.remove('sessly-i18n-pending');},2500);}catch(e){}" }} />
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <style id="sessly-chrome" dangerouslySetInnerHTML={{ __html: CHROME_CSS }} />
        <ScrollViewStyleReset />
        {headNodes}
        <link rel="preload" href="/marketplace/fonts/manrope-latin-600-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/marketplace/fonts/manrope-latin-ext-600-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/marketplace/fonts/manrope-latin-800-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/marketplace/fonts/manrope-latin-ext-800-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="stylesheet" href="/marketplace/fonts.css" />
        <style id="sessly-web-shell-css" dangerouslySetInnerHTML={{ __html: WEB_CSS }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
