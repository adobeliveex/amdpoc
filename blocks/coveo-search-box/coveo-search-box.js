import {
  element, initialize, integer, loadAtomic, loadConfiguration, readConfig, resolveLanguage,
  showError,
} from '../../scripts/coveo.js';

export default async function decorate(block) {
  try {
    if (block.querySelector('atomic-search-interface')) return;
    const options = readConfig(block);
    if (!options['redirect-url'] || !options['search-hub']) throw new Error('Search Box requires redirect URL and search hub');
    const redirect = new URL(options['redirect-url'], window.location.href);
    if (!['http:', 'https:'].includes(redirect.protocol)) throw new Error('Invalid redirect URL');
    const config = await loadConfiguration(options['config-path']);
    const language = resolveLanguage(options.language);
    const searchInterface = element('atomic-search-interface', {
      language, 'search-hub': options['search-hub'], 'reflect-state-in-url': 'false',
    }, [element('atomic-search-box', {
      'redirection-url': redirect.href,
      'minimum-query-length': integer(options['minimum-query-length'], 0, 0, 100),
    })]);
    block.replaceChildren(searchInterface);
    await loadAtomic();
    const cleanup = await initialize(searchInterface, { ...config, thesaurus: {} }, language);
    const observer = new MutationObserver(() => {
      if (!searchInterface.isConnected) {
        cleanup();
        observer.disconnect();
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  } catch (error) {
    showError(block, error);
  }
}
