(() => {
  const articleRoot = document.querySelector('main .project');
  if (!articleRoot) return;

  const sourceLink = document.querySelector('.article-source .source-link');

  document.body.classList.add('protect-copy');

  document.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.project, .article-source')) {
      event.preventDefault();
    }
  });

  const blockClipboard = (event) => {
    const selection = window.getSelection();
    // Also catch Select All selections that start outside the article.
    const includesArticle = selection && Array.from(
      { length: selection.rangeCount },
      (_, index) => selection.getRangeAt(index)
    ).some((range) => range.intersectsNode(articleRoot));
    if (articleRoot.contains(event.target) || includesArticle) {
      event.preventDefault();
    }
  };
  document.addEventListener('copy', blockClipboard);
  document.addEventListener('cut', blockClipboard);

  articleRoot.addEventListener('dragstart', (event) => event.preventDefault());

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (key === 's' || key === 'p')) {
      event.preventDefault();
    }
  });

  // Preserve the existing folding scope; copy protection does not require folding.
  if (!sourceLink) return;

  const blocks = Array.from(articleRoot.children).filter((element) => {
    if (!(element instanceof HTMLElement)) return false;
    return !element.querySelector('.back-link');
  });

  if (blocks.length <= 4) return;

  const foldStartIndex = 4;
  const foldBlocks = blocks.slice(foldStartIndex);
  if (!foldBlocks.length) return;

  const foldWrap = document.createElement('div');
  foldWrap.className = 'article-fold';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'article-fold-toggle';
  toggle.textContent = '继续阅读 / Continue reading';

  toggle.addEventListener('click', () => {
    foldWrap.classList.add('is-open');
    toggle.remove();
  });

  const backLinkBlock = Array.from(articleRoot.children).find((element) =>
    element.querySelector?.('.back-link')
  );

  const insertionPoint = backLinkBlock || null;
  articleRoot.insertBefore(toggle, insertionPoint);
  articleRoot.insertBefore(foldWrap, toggle);
  foldBlocks.forEach((block) => foldWrap.appendChild(block));
})();
