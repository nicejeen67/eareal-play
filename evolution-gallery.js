export function renderEvolution(container, playerName, images = []) {
    container.replaceChildren();
    container.hidden = images.length === 0;
    if (!images.length) return;

    const heading = document.createElement('h3');
    heading.textContent = playerName + ' · 1~10단계 성장 모습';
    const grid = document.createElement('ol');
    grid.className = 'evolution-grid';

    images.forEach((source, index) => {
        const stage = index + 1;
        const cell = document.createElement('li');
        const frame = document.createElement('figure');
        const image = document.createElement('img');
        image.src = source;
        image.alt = playerName + ' ' + stage + '단계 성장 모습';
        image.loading = 'lazy';
        image.decoding = 'async';
        const caption = document.createElement('figcaption');
        caption.textContent = stage + '단계';
        frame.append(image, caption);
        cell.append(frame);
        grid.append(cell);
    });

    container.append(heading, grid);
}
