import { twinSize, twinLimits } from './monument-twin';
import { limits as singleLimits, original as singleSize } from './monument-lp';
export function projectMessage(params: URLSearchParams) {
  const paired = params.get('project') === 'twin-gable';
  if (!paired && params.get('project') !== 'pediment') return;
  const limits = paired ? twinLimits : singleLimits,
    original = paired ? twinSize : singleSize;
  const dimensions = (Object.keys(limits) as Array<keyof typeof limits>).map(
    (k) => {
      const n = Number(params.get(k));
      return Number.isInteger(n) && n >= limits[k][0] && n <= limits[k][1]
        ? n
        : original[k];
    },
  );
  const style = params.get('style');
  if (style === '100' || style === '101')
    return [
      'Please quote a ' +
        (style === '100' ? 'laser-etched' : 'traditional') +
        (paired
          ? ' Twin Gable full monument with two tablets and two ledgers.'
          : ' full monument with a pediment and twin pillars.'),
      dimensions.join(' × ') + ' mm (width × length × height)',
      '',
      'Materials, additions and family traditions to consider: ',
    ].join('\n');
  return undefined;
}
