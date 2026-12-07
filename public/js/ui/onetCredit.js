// O*NET Web Services' terms: a site that uses its search says so, with a link, right by the results.
// Shown only when the server says O*NET helped with this search (the answer has onet: true).
export const ONET_CREDIT = '<p class="small muted onet-credit">This site incorporates information from <a href="https://services.onetcenter.org/" target="_blank" rel="noopener">O*NET Web Services ↗</a> by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). O*NET® is a trademark of USDOL/ETA.</p>';

export const onetCredit = r => (r?.onet ? ONET_CREDIT : '');
