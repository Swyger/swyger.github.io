export function initBlogFilters() {
  const root = document.querySelector('[data-blog-index]');
  if (!root) return;

  const form = root.querySelector('[data-blog-filters]');
  const body = root.querySelector('[data-post-list]');
  const rows = [...root.querySelectorAll('[data-post-row]')];
  const status = root.querySelector('[data-filter-status]');
  const noResults = root.querySelector('[data-no-results]');
  const dateError = root.querySelector('[data-date-error]');
  const tagChoice = form?.querySelector('[data-tag-choice]');
  const selectedTagList = form?.querySelector('[data-selected-tags]');
  if (!form || !body || !status || !noResults || !dateError || !tagChoice || !selectedTagList) return;

  const availableTags = new Set([...tagChoice.options].map((option) => option.value).filter(Boolean));
  const selectedTags = new Set(
    new URLSearchParams(location.search).getAll('tag').filter((tag) => availableTags.has(tag)),
  );

  const normalize = (value) => value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const parseDate = (value) => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
    if (!match) return value.trim() === '' ? '' : null;
    const [, dayText, monthText, yearText] = match;
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
    return `${yearText}-${monthText}-${dayText}`;
  };

  const renderSelectedTags = () => {
    selectedTagList.replaceChildren();
    for (const tag of selectedTags) {
      const option = [...tagChoice.options].find((item) => item.value === tag);
      if (!option) continue;

      const chip = document.createElement('li');
      chip.className = 'selected-tag';
      const label = document.createElement('span');
      label.textContent = option.textContent ?? tag;
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.dataset.removeTag = tag;
      removeButton.setAttribute('aria-label', `Remove ${label.textContent} tag`);
      removeButton.textContent = 'x';
      chip.append(label, removeButton);
      selectedTagList.append(chip);
    }

    for (const option of tagChoice.options) {
      option.disabled = Boolean(option.value && selectedTags.has(option.value));
    }
    tagChoice.value = '';
    selectedTagList.hidden = selectedTags.size === 0;
  };

  const scoreSearch = (row, terms) => {
    if (terms.length === 0) return 0;
    const title = normalize(row.dataset.title ?? '');
    const description = normalize(row.dataset.description ?? '');
    const bodyText = normalize(row.dataset.search ?? '');
    const tags = JSON.parse(row.dataset.tags ?? '[]').map(normalize);

    return terms.reduce((score, term) => {
      if (title === term) score += 12;
      else if (title.startsWith(term)) score += 8;
      else if (title.includes(term)) score += 5;
      if (tags.includes(term)) score += 5;
      else if (tags.some((tag) => tag.includes(term))) score += 3;
      if (description.includes(term)) score += 3;
      if (bodyText.includes(term)) score += 1;
      return score;
    }, 0);
  };

  const update = () => {
    const values = new FormData(form);
    const query = normalize(String(values.get('search') ?? '').trim());
    const terms = query.split(/\s+/).filter(Boolean);
    const minWordsValue = String(values.get('minWords') ?? '');
    const maxWordsValue = String(values.get('maxWords') ?? '');
    const minWords = minWordsValue === '' ? 0 : Number(minWordsValue);
    const maxWords = maxWordsValue === '' ? Infinity : Number(maxWordsValue);
    const fromDate = parseDate(String(values.get('fromDate') ?? ''));
    const toDate = parseDate(String(values.get('toDate') ?? ''));
    const validDates = fromDate !== null && toDate !== null;
    const sort = String(values.get('sort') ?? 'relevance');
    const selectedTagLabels = [...selectedTags].map((tag) => {
      const option = [...tagChoice.options].find((item) => item.value === tag);
      return option?.textContent?.trim() ?? tag;
    });

    const results = rows.map((row) => {
      const words = Number(row.dataset.wordCount);
      const date = row.dataset.date.slice(0, 10);
      const tags = JSON.parse(row.dataset.tags ?? '[]');
      const score = scoreSearch(row, terms);
      return {
        row,
        score,
        matches: [...selectedTags].every((tag) => tags.includes(tag))
          && words >= minWords
          && words <= maxWords
          && validDates
          && (!fromDate || date >= fromDate)
          && (!toDate || date <= toDate)
          && (terms.length === 0 || score > 0),
      };
    });

    results.sort((a, b) => {
      const dateDifference = Date.parse(b.row.dataset.date) - Date.parse(a.row.dataset.date);
      if (sort === 'oldest') return -dateDifference;
      if (sort === 'shortest') {
        return Number(a.row.dataset.wordCount) - Number(b.row.dataset.wordCount) || dateDifference;
      }
      if (sort === 'longest') {
        return Number(b.row.dataset.wordCount) - Number(a.row.dataset.wordCount) || dateDifference;
      }
      if (sort === 'relevance' && b.score !== a.score) return b.score - a.score;
      return dateDifference;
    });

    let visibleCount = 0;
    for (const result of results) {
      result.row.hidden = !result.matches;
      body.append(result.row);
      if (result.matches) visibleCount++;
    }

    const countLabel = `${visibleCount} ${visibleCount === 1 ? 'post' : 'posts'}`;
    status.textContent = !validDates
      ? 'Fix the date format to filter posts.'
      : selectedTags.size > 0
        ? `${countLabel} shown, matching all selected tags: ${selectedTagLabels.join(', ')}`
        : `${countLabel} shown`;
    dateError.hidden = validDates;
    noResults.hidden = !validDates || rows.length === 0 || visibleCount > 0;
  };

  renderSelectedTags();
  tagChoice.addEventListener('change', () => {
    if (tagChoice.value) selectedTags.add(tagChoice.value);
    renderSelectedTags();
    update();
  });
  selectedTagList.addEventListener('click', (event) => {
    const removeButton = event.target instanceof Element
      ? event.target.closest('[data-remove-tag]')
      : null;
    if (!removeButton) return;
    selectedTags.delete(removeButton.dataset.removeTag);
    renderSelectedTags();
    update();
  });
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('reset', () => {
    requestAnimationFrame(() => {
      selectedTags.clear();
      renderSelectedTags();
      history.replaceState(null, '', location.pathname);
      update();
    });
  });

  update();
}
