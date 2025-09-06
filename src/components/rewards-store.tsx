// src/components/rewards-store.tsx
'use client';

import React, { useState } from 'react';
import type { StoreItem, Purchase } from '@/types/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogTrigger, DialogContent } from '@/components/ui/dialog';
import { Plus, Trash2, Edit, ShoppingCart, Gem, History } from 'lucide-react';
import { cn, formatMilliseconds } from '@/lib/utils';
import { AddEditRewardDialog } from './add-edit-reward-dialog';
import { Separator } from './ui/separator';

interface RewardsStoreProps {
    items: StoreItem[];
    points: number;
    purchaseHistory: Purchase[];
    onSave: (itemData: Omit<StoreItem, 'id'>, id?: string) => void;
    onDelete: (id: string) => void;
    onRedeem: (item: StoreItem) => void;
}

const StoreItemCard = ({ item, points, onRedeem, onEdit, onDelete }: { item: StoreItem; points: number; onRedeem: (item: StoreItem) => void; onEdit: () => void; onDelete: () => void; }) => {
    const canAfford = points >= item.price;
    return (
        <Card className={cn(
            "flex flex-col justify-between shadow-lg border-l-4 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1",
            canAfford ? 'border-green-500 bg-green-500/5' : 'border-muted-foreground/30 bg-muted/20 opacity-70'
        )}>
            <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-bold text-card-foreground">{item.name}</CardTitle>
                    <div className="flex items-center gap-1.5 font-semibold text-amber-500 text-base">
                        <Gem className="h-4 w-4" />
                        <span>{item.price}</span>
                    </div>
                </div>
                {item.description && <CardDescription className="pt-1 text-sm">{item.description}</CardDescription>}
            </CardHeader>
            <CardContent>
                <div className="flex gap-2">
                    <Button onClick={() => onRedeem(item)} disabled={!canAfford} className="w-full bg-green-600 hover:bg-green-700 text-white disabled:bg-muted-foreground">
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Redeem
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onEdit}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={onDelete} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                </div>
            </CardContent>
        </Card>
    );
};

export function RewardsStore({ items, points, purchaseHistory, onSave, onDelete, onRedeem }: RewardsStoreProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<StoreItem | undefined>(undefined);

    const handleOpenEdit = (item: StoreItem) => {
        setEditingItem(item);
        setIsFormOpen(true);
    };

    const handleOpenAdd = () => {
        setEditingItem(undefined);
        setIsFormOpen(true);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
                <Card className="shadow-xl border-l-4 border-amber-500 bg-card">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between text-xl font-bold text-card-foreground">
                            <span className="flex items-center gap-2">
                                <ShoppingCart className="h-6 w-6 text-amber-500" />
                                Rewards Store
                            </span>
                            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                                <DialogTrigger asChild>
                                    <Button onClick={handleOpenAdd}>
                                        <Plus className="mr-2 h-4 w-4" /> Add Reward
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <AddEditRewardDialog
                                        item={editingItem}
                                        onSave={onSave}
                                        onClose={() => setIsFormOpen(false)}
                                    />
                                </DialogContent>
                            </Dialog>
                        </CardTitle>
                        <CardDescription>Spend your hard-earned points on custom rewards.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {items.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {items.sort((a, b) => a.price - b.price).map(item => (
                                    <StoreItemCard
                                        key={item.id}
                                        item={item}
                                        points={points}
                                        onRedeem={onRedeem}
                                        onEdit={() => handleOpenEdit(item)}
                                        onDelete={() => onDelete(item.id)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-muted-foreground italic">
                                The store is empty. Add a reward to get started!
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            
            <div className="lg:col-span-1">
                 <Card className="shadow-xl border-l-4 border-gray-400 bg-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl font-bold text-card-foreground">
                           <History className="h-6 w-6 text-gray-400" />
                            Purchase History
                        </CardTitle>
                         <CardDescription>A log of all your redeemed rewards.</CardDescription>
                    </CardHeader>
                     <CardContent>
                         {purchaseHistory.length > 0 ? (
                             <ScrollArea className="h-[400px] w-full rounded-md border p-3">
                                 <ul className="space-y-3">
                                     {purchaseHistory.map(purchase => (
                                         <li key={purchase.id} className="flex justify-between items-center group p-2 rounded-md hover:bg-muted/50">
                                             <div>
                                                 <p className="font-semibold">{purchase.name}</p>
                                                 <p className="text-sm text-muted-foreground">
                                                     {new Date(purchase.timestamp).toLocaleDateString()}
                                                 </p>
                                             </div>
                                             <div className="flex items-center gap-1 font-semibold text-amber-500 text-sm">
                                                <Gem className="h-3.5 w-3.5" />
                                                <span>{purchase.price}</span>
                                             </div>
                                         </li>
                                     ))}
                                 </ul>
                             </ScrollArea>
                         ) : (
                             <div className="text-center py-12 text-muted-foreground italic">
                                No rewards redeemed yet.
                            </div>
                         )}
                     </CardContent>
                 </Card>
            </div>
        </div>
    );
}
