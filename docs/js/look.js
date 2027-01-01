// What a guy can look like. A look is a plain object of small numbers, one per field, and travels as a short string.
// The same look drives the person in the house, at the table, and the rider on the mountain.
// tab: where the avatar screen shows it. kind: 'pick' (named options) or 'color' (swatches).
const pick = (id, tab, label, ...opts) => ({ id, tab, label, kind: 'pick', opts: opts.map(l => ({ l })) }), color = (id, tab, label, ...opts) => ({ id, tab, label, kind: 'color', opts: opts.map(([l, c]) => ({ l, c })) });
export const FIELDS = [
  pick('face', 'face', 'Face', 'One', 'Two', 'Three', 'Four'),
  color('skin', 'face', 'Skin', ['Fair', '#efc8ae'], ['Light', '#e3b295'], ['Tan', '#c98f6b'], ['Olive', '#b98a62'], ['Brown', '#8a5a3c'], ['Dark', '#5a3826']),
  color('eyes', 'face', 'Eyes', ['Brown', '#5a3a22'], ['Blue', '#5f86a8'], ['Green', '#6a8060'], ['Gray', '#7f8890']),
  pick('hair', 'face', 'Hair', 'None', 'Buzzed', 'Side part', 'Swept up', 'Messy', 'Curly', 'Long'),
  color('hairc', 'face', 'Hair color', ['Black', '#17130f'], ['Dark brown', '#33241a'], ['Brown', '#5b3f29'], ['Red', '#8a4526'], ['Blond', '#b8935a'], ['Gray', '#8b8884'], ['White', '#d9d6d0'], ['Brown going gray', '#5d4d3f']),
  pick('beard', 'face', 'Beard', 'None', 'Stubble', 'Goatee', 'Short', 'Full', 'Mustache'),
  color('beardc', 'face', 'Beard color', ['Black', '#1b1511'], ['Dark brown', '#3a281c'], ['Brown', '#5f4029'], ['Reddish', '#75503b'], ['Blond', '#b08c5a'], ['Gray', '#8f8c88'], ['White', '#dcd9d3']),
  pick('gray', 'face', 'Gray in the beard', 'None', 'Some at the chin', 'Half', 'Most of it'),
  pick('build', 'face', 'Build', 'Thin', 'Average', 'Strong', 'Big'),
  pick('top', 'house', 'Shirt', 'T-shirt', 'Button down', 'Flannel', 'Sweater', 'Hoodie', 'Vest over shirt', 'Polo', 'Loud sweater'),
  color('topc', 'house', 'Shirt color', ['Gray', '#a9aaa6'], ['Black', '#1b1b1f'], ['White', '#e6e2d8'], ['Cream', '#dccdb0'], ['Green', '#2c6a45'], ['Navy', '#27324a'], ['Red', '#8c2f2a'], ['Blue', '#4b6a8c'], ['Purple', '#33229a']),
  color('pants', 'house', 'Pants', ['Jeans', '#33415c'], ['Dark jeans', '#1f2738'], ['Black', '#1c1c20'], ['Khaki', '#a08c68'], ['Gray', '#5a5c62']),
  pick('hat', 'house', 'Hat', 'None', 'Trucker cap', 'Ball cap', 'Beanie'),
  color('hatc', 'house', 'Hat color', ['Gray', '#6d7076'], ['Light gray', '#b9bcc2'], ['Black', '#1c1c20'], ['Navy', '#27324a'], ['Green', '#3d5a3a'], ['Red', '#8c2f2a'], ['Cream', '#dccdb0']),
  pick('specs', 'house', 'Glasses', 'None', 'Black sunglasses', 'Glasses'),
  color('jacket', 'ride', 'Ski jacket', ['Black', '#17171c'], ['Cream', '#dccdb0'], ['Olive', '#6f7a35'], ['Silver', '#c3c8d0'], ['Green', '#1f7a45'], ['Blue', '#2b62b8'], ['Red', '#b02a2a'], ['Orange', '#d8671f'], ['Purple', '#5d3f9a']),
  color('zip', 'ride', 'Zips', ['Same', ''], ['Orange', '#ff6a2a'], ['Red', '#d8262a'], ['Yellow', '#ffcf3a'], ['Black', '#17171c'], ['White', '#eeeeee']),
  color('ski', 'ride', 'Ski pants', ['Charcoal', '#33343c'], ['Black', '#1d1d22'], ['Navy', '#27324a'], ['Cream', '#c9bda2'], ['Olive', '#4f5630'], ['Red', '#8c2f2a']),
  color('helmet', 'ride', 'Helmet', ['Black', '#1d1d22'], ['White', '#d8dade'], ['Gray', '#6d7076'], ['Navy', '#27324a'], ['Red', '#b02a2a'], ['Green', '#3d5a3a']),
  color('lens', 'ride', 'Goggles', ['Amber', '#ffb45a'], ['Blue and purple', '#5a5cff'], ['Green', '#3fd08a'], ['Red', '#ff4d5e'], ['Smoke', '#4a4f5a']),
  pick('pack', 'ride', 'Backpack', 'No', 'Black, chest strap'),
];
const F = Object.fromEntries(FIELDS.map(f => [f.id, f])), at = (id, name) => Math.max(0, F[id].opts.findIndex(o => o.l === name)), make = o => Object.fromEntries(FIELDS.map(f => [f.id, o[f.id] === undefined ? 0 : at(f.id, o[f.id])]));
// where each of the four starts. a to d are the people ids the story uses
export const START = {
  a: make({ face: 'One', hair: 'Swept up', hairc: 'Brown going gray', beard: 'Short', beardc: 'Reddish', gray: 'Half', build: 'Big', top: 'Button down', topc: 'Black', pants: 'Dark jeans', jacket: 'Black', ski: 'Charcoal' }),
  b: make({ face: 'Two', eyes: 'Gray', hair: 'Swept up', hairc: 'Black', beard: 'Short', beardc: 'Black', gray: 'Some at the chin', build: 'Strong', top: 'Button down', topc: 'Gray', pants: 'Dark jeans', jacket: 'Cream', ski: 'Charcoal' }),
  c: make({ face: 'Three', hair: 'Side part', hairc: 'Dark brown', beard: 'Goatee', beardc: 'Reddish', build: 'Average', top: 'Flannel', topc: 'Cream', hat: 'Trucker cap', hatc: 'Gray', jacket: 'Olive', zip: 'Orange', ski: 'Charcoal', helmet: 'Black', lens: 'Blue and purple', pack: 'Black, chest strap' }),
  d: make({ face: 'Four', eyes: 'Gray', hair: 'Curly', hairc: 'Dark brown', build: 'Thin', top: 'Loud sweater', topc: 'Purple', hat: 'Beanie', hatc: 'Black', pants: 'Dark jeans', jacket: 'Silver', ski: 'Navy', helmet: 'Navy' }),
};
// one letter or digit per field, version first, so an old phone never misreads a new one
const V = '1', C = '0123456789abcdefghijklmnopqrstuvwxyz';
export const code = k => V + FIELDS.map(f => C[k[f.id]] || '0').join('');
export function parse(s, start) { const d = START[start] || START.a; if (typeof s !== 'string' || s.length !== FIELDS.length + 1 || s[0] !== V) return { ...d }; const o = {}; FIELDS.forEach((f, i) => { const v = C.indexOf(s[i + 1]); o[f.id] = v >= 0 && v < f.opts.length ? v : d[f.id]; }); return o; }
export const col = (k, id) => F[id].opts[k[id]].c, named = (k, id) => F[id].opts[k[id]].l;
