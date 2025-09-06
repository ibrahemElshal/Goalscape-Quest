// src/types/store.ts

export interface StoreItem {
    id: string;
    name: string;
    description?: string;
    price: number; // in points
}

export interface Purchase {
    id: string; // unique id for the purchase itself
    itemId: string; // id of the StoreItem that was purchased
    name: string; // name of the item at time of purchase
    price: number; // price at time of purchase
    timestamp: number;
}
