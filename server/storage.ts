// No storage needed — all data is static client-side pricing data

export interface IStorage {}

export class MemStorage implements IStorage {}

export const storage = new MemStorage();
