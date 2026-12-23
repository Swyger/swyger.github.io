export function initAnnotations() {
  const annotationButtons = document.querySelectorAll('.markdown .annotation-trigger');
  const lastAnnotationByBlock = new Map();

  annotationButtons.forEach((button, index) => {
    const panelId = button.dataset.annotationPanel;
    let annotation;

    if (panelId) {
      annotation = document.getElementById(panelId);
      if (!(annotation instanceof HTMLElement) || !annotation.classList.contains('annotation-content')) {
        console.error(`Annotation panel "${panelId}" was not found.`);
        return;
      }
    } else {
      const annotationText = button.dataset.annotation?.trim();
      if (!annotationText) {
        console.error('Annotation buttons require non-empty annotation text or a panel reference.');
        return;
      }

      const block = button.closest('p, h1, h2, h3, h4, h5, h6, li, blockquote');
      if (!block) {
        console.error('Annotation buttons must be inside a paragraph, heading, list item, or blockquote.');
        return;
      }

      annotation = document.createElement('div');
      annotation.className = 'annotation-content';
      annotation.id = `annotation-${index + 1}`;
      annotation.textContent = annotationText;

      const previousAnnotation = lastAnnotationByBlock.get(block) ?? block;
      previousAnnotation.after(annotation);
      lastAnnotationByBlock.set(block, annotation);
    }

    annotation.hidden = true;
    button.setAttribute('aria-controls', annotation.id);
    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', () => {
      const isExpanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!isExpanded));
      annotation.hidden = isExpanded;
    });
  });
}
