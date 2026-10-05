export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText ? oldText.split('\n') : [];
  const newLines = newText ? newText.split('\n') : [];

  const diff: DiffLine[] = [];
  let oldIdx = 0;
  let newIdx = 0;

  // Simple Longest Common Subsequence or line match
  while (oldIdx < oldLines.length || newIdx < newLines.length) {
    if (oldIdx < oldLines.length && newIdx < newLines.length && oldLines[oldIdx] === newLines[newIdx]) {
      diff.push({
        type: 'unchanged',
        content: oldLines[oldIdx],
        oldLineNumber: oldIdx + 1,
        newLineNumber: newIdx + 1,
      });
      oldIdx++;
      newIdx++;
    } else {
      // Look ahead for matching line
      let matchInNew = -1;
      for (let i = newIdx + 1; i < Math.min(newIdx + 8, newLines.length); i++) {
        if (oldIdx < oldLines.length && oldLines[oldIdx] === newLines[i]) {
          matchInNew = i;
          break;
        }
      }

      let matchInOld = -1;
      for (let j = oldIdx + 1; j < Math.min(oldIdx + 8, oldLines.length); j++) {
        if (newIdx < newLines.length && oldLines[j] === newLines[newIdx]) {
          matchInOld = j;
          break;
        }
      }

      if (matchInNew !== -1 && (matchInOld === -1 || matchInNew - newIdx <= matchInOld - oldIdx)) {
        while (newIdx < matchInNew) {
          diff.push({
            type: 'added',
            content: newLines[newIdx],
            newLineNumber: newIdx + 1,
          });
          newIdx++;
        }
      } else if (matchInOld !== -1) {
        while (oldIdx < matchInOld) {
          diff.push({
            type: 'removed',
            content: oldLines[oldIdx],
            oldLineNumber: oldIdx + 1,
          });
          oldIdx++;
        }
      } else {
        if (oldIdx < oldLines.length) {
          diff.push({
            type: 'removed',
            content: oldLines[oldIdx],
            oldLineNumber: oldIdx + 1,
          });
          oldIdx++;
        }
        if (newIdx < newLines.length) {
          diff.push({
            type: 'added',
            content: newLines[newIdx],
            newLineNumber: newIdx + 1,
          });
          newIdx++;
        }
      }
    }
  }

  return diff;
}
