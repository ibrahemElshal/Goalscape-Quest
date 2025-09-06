// src/components/add-edit-reward-dialog.tsx
'use client';

import React, { useState } from 'react';
import type { StoreItem } from '@/types/store';
import { Button } from '@/components/ui/button';
import { DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Gem } from 'lucide-react';

interface AddEditRewardDialogProps {
    item?: StoreItem;
    onSave: (itemData: Omit<StoreItem, 'id'>, id?: string) => void;
    onClose: () => void;
}

export function AddEditRewardDialog({ item, onSave, onClose }: AddEditRewardDialogProps) {
    const [name, setName] = useState(item?.name || '');
    const [description, setDescription] = useState(item?.description || '');
    const [price, setPrice] = useState(item?.price || 10);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!name.trim()) newErrors.name = 'Reward name is required.';
        if (price <= 0) newErrors.price = 'Price must be a positive number.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        
        onSave({ name, description, price }, item?.id);
        onClose();
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>{item ? 'Edit Reward' : 'Create New Reward'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="name">Reward Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className={cn(errors.name && 'border-destructive')} placeholder="e.g., 15-minute break" />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., Watch one YouTube video guilt-free" />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="price" className="flex items-center gap-2">
                        <Gem className="h-4 w-4 text-amber-500" />
                        Price (in points)
                    </Label>
                    <Input id="price" type="number" value={price} onChange={(e) => setPrice(parseInt(e.target.value, 10) || 0)} min="1" className={cn(errors.price && 'border-destructive')} />
                     {errors.price && <p className="text-sm text-destructive">{errors.price}</p>}
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
                </DialogClose>
                <Button type="button" onClick={handleSubmit}>Save Reward</Button>
            </DialogFooter>
        </>
    );
}
