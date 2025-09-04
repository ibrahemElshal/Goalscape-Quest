// src/components/add-edit-skill-dialog.tsx
'use client';

import React, { useState } from 'react';
import type { Skill, Condition } from '@/types/skill';
import { Button } from '@/components/ui/button';
import { DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { PlusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';


type SkillFormData = Omit<Skill, 'id' | 'status' | 'conditions'> & {
    conditions: Omit<Condition, 'current' | 'id'>[];
};

interface AddEditSkillDialogProps {
    skill?: Skill;
    onSave: (data: SkillFormData | Skill) => void;
    onClose: () => void;
    existingSkillNames: string[];
}

export function AddEditSkillDialog({ skill, onSave, onClose, existingSkillNames }: AddEditSkillDialogProps) {
    const [formData, setFormData] = useState<SkillFormData>({
        name: skill?.name || '',
        description: skill?.description || '',
        level: skill?.level || 'Beginner',
        dependencies: skill?.dependencies || [],
        reward: skill?.reward || { skillPoints: 100 },
        conditions: skill?.conditions.map(({ id, current, ...rest}) => rest) || [{ type: 'task_completion', description: '', target: 1 }],
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.name.trim()) newErrors.name = 'Skill name is required.';
        if (formData.conditions.some(c => !c.description.trim())) newErrors.conditions = 'Condition description cannot be empty.';
        if (formData.conditions.some(c => c.target <= 0)) newErrors.target = 'Condition target must be positive.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSubmit = () => {
        if (!validate()) return;
        
        if(skill) {
             onSave({ ...skill, ...formData });
        } else {
            onSave(formData);
        }
    };
    
    const handleConditionChange = (index: number, field: keyof Omit<Condition, 'id' | 'current'>, value: string | number) => {
        const newConditions = [...formData.conditions];
        (newConditions[index] as any)[field] = value;
        setFormData(prev => ({...prev, conditions: newConditions }));
    }

    const addCondition = () => {
        setFormData(prev => ({
            ...prev,
            conditions: [...prev.conditions, { type: 'task_completion', description: '', target: 1 }]
        }));
    };
    
    const removeCondition = (index: number) => {
        const newConditions = formData.conditions.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, conditions: newConditions }));
    }
    
    const handleDependencyChange = (skillId: string) => {
        setFormData(prev => {
            const newDependencies = prev.dependencies?.includes(skillId)
                ? prev.dependencies.filter(id => id !== skillId)
                : [...(prev.dependencies || []), skillId];
            return { ...prev, dependencies: newDependencies };
        });
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{skill ? 'Edit Skill' : 'Create New Skill'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label htmlFor="name">Skill Name</Label>
                    <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value })} className={cn(errors.name && "border-destructive")} />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="level">Level</Label>
                        <Select value={formData.level} onValueChange={(value: 'Beginner' | 'Intermediate' | 'Expert') => setFormData({...formData, level: value})}>
                            <SelectTrigger id="level">
                                <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Beginner">Beginner</SelectItem>
                                <SelectItem value="Intermediate">Intermediate</SelectItem>
                                <SelectItem value="Expert">Expert</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="skillPoints">Skill Points Reward</Label>
                        <Input id="skillPoints" type="number" value={formData.reward.skillPoints} onChange={(e) => setFormData({...formData, reward: {...formData.reward, skillPoints: parseInt(e.target.value, 10) || 0}})} />
                    </div>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="badge">Badge Reward</Label>
                    <Input id="badge" value={formData.reward.badge} onChange={(e) => setFormData({...formData, reward: {...formData.reward, badge: e.target.value}})} placeholder="e.g., 'JS Apprentice'"/>
                </div>

                <div className="space-y-2">
                   <Label>Conditions</Label>
                   {errors.conditions && <p className="text-sm text-destructive">{errors.conditions}</p>}
                   <ScrollArea className="max-h-[150px] w-full space-y-2 rounded-md border p-3">
                       {formData.conditions.map((condition, index) => (
                           <div key={index} className="flex items-end gap-2 p-2 rounded bg-muted/50">
                               <div className="flex-grow space-y-2">
                                   <Input placeholder="Condition description (e.g., Solve 10 problems)" value={condition.description} onChange={e => handleConditionChange(index, 'description', e.target.value)} />
                                   <Input type="number" placeholder="Target" value={condition.target} onChange={e => handleConditionChange(index, 'target', parseInt(e.target.value,10) || 1)} className="w-24" />
                               </div>
                               <Button variant="ghost" size="icon" onClick={() => removeCondition(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                           </div>
                       ))}
                   </ScrollArea>
                    <Button variant="outline" size="sm" onClick={addCondition} className="mt-2"><PlusCircle className="mr-2 h-4 w-4"/>Add Condition</Button>
                </div>
                
                 <div className="space-y-2">
                    <Label>Dependencies (Optional)</Label>
                    <ScrollArea className="max-h-[100px] w-full space-y-1 rounded-md border p-3">
                        {existingSkillNames.filter(name => name !== skill?.name).map((name, i) => {
                            const skillId = name.toLowerCase().replace(/\s+/g, '_'); // This is a simplification and assumes IDs are generated this way
                            return (
                            <div key={i} className="flex items-center space-x-2">
                                <Checkbox 
                                    id={`dep-${i}`} 
                                    checked={formData.dependencies?.includes(skillId)}
                                    onCheckedChange={() => handleDependencyChange(skillId)}
                                />
                                <label htmlFor={`dep-${i}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{name}</label>
                            </div>
                        )})}
                        {existingSkillNames.length <= 1 && <p className="text-xs text-muted-foreground">No other skills to depend on.</p>}
                    </ScrollArea>
                 </div>

            </div>
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button></DialogClose>
                <Button type="button" onClick={handleSubmit}>Save Skill</Button>
            </DialogFooter>
        </>
    );
}
