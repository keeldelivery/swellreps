// Transport is bounded separately from decoded data. Full local exports are
// never truncated to fit the upload channel.
const BACKUP_TRANSPORT_BYTES=4*1024*1024;
const BACKUP_DECODED_BYTES=64*1024*1024;
const BACKUP_HISTORY_LIMIT=10000;
export { BACKUP_TRANSPORT_BYTES, BACKUP_DECODED_BYTES, BACKUP_HISTORY_LIMIT };
