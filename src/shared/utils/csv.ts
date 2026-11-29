/** Parses quoted CSV without losing column positions. */
export function parseCSV(raw:string): Record<string,string>[] {
  const text=raw.replace(/^\uFEFF/,'');const grid:string[][]=[];let row:string[]=[],cell='',quoted=false;
  for(let index=0;index<text.length;index++) {const c=text[index];if(c==='"'){if(quoted&&text[index+1]==='"'){cell+='"';index++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&text[index+1]==='\n')index++;row.push(cell);if(row.some(v=>v.trim()))grid.push(row);row=[];cell='';}else cell+=c;}
  if(quoted)throw new Error('CSV contains an unfinished quoted value.');
  row.push(cell);if(row.some(v=>v.trim()))grid.push(row);
  const headers=grid.shift()?.map(value=>value.trim())||[];
  if(!headers.length||headers.some(h=>!h)||new Set(headers.map(h=>h.toLowerCase())).size!==headers.length)throw new Error('Every column needs a unique, non-empty header.');
  if(grid.length>10000)throw new Error('Import up to 10,000 rows at a time.');
  if(grid.some(row=>row.length!==headers.length))throw new Error('Each row must have the same number of columns as the header.');
  return grid.map(row=>Object.fromEntries(headers.map((header,index)=>[header,row[index].trim()])));
}
