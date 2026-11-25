import { getStore } from '@netlify/blobs';
import { createBackupHandler } from '../lib/backup-api.mjs';
export default createBackupHandler({getStore,env:key=>Netlify.env.get(key)});
export const config={rateLimit:{action:'rate_limit',aggregateBy:['domain','ip'],windowSize:60,windowLimit:20}};
