import type { Locator, Page } from '@playwright/test';

// Keeps clear of the round corners.
const EDGE_INSET_PX = 12;

// The pixels of a row's top edge near its left end, in its middle and near its right end, as
// drawn: a style can say an outline is there while a box around it clips it away.
export async function readRowEdgePixels(page: Page, row: Locator): Promise<Buffer[]> {
  const box = await row.boundingBox();
  if (!box) throw new Error('The row is not on screen');
  const xs = [
    box.x + EDGE_INSET_PX,
    box.x + box.width / 2,
    Math.min(box.x + box.width, page.viewportSize()?.width ?? Infinity) - EDGE_INSET_PX,
  ];
  return Promise.all(
    xs.map(x =>
      page.screenshot({ clip: { x: Math.round(x), y: Math.floor(box.y), width: 1, height: 1 } }),
    ),
  );
}
