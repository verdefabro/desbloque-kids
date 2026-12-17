import { getStore } from '../api/_lib/lib/store';
import { purge } from '../api/_lib/jobs/retention';

const store = await getStore();
console.log('Retención:', await purge(store));
