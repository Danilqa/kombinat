// Stops the click before the demo's router sees it, so the browser loads the site's page as a new document.
export function openSiteLinksAsDocuments(paths: string[]) {
  document.addEventListener(
    'click',
    event => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (link === null || link.origin !== window.location.origin) return;
      if (paths.includes(link.pathname)) event.stopPropagation();
    },
    { capture: true },
  );
}
