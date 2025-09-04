
// src/components/skill-tree.tsx
'use client';

import React, { useState } from 'react';
import type { Skill } from '@/types/skill';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogContent } from '@/components/ui/dialog';
import { Lock, Unlock, Zap, Trophy, GitBranch, Plus, Trash2, Settings2, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AddEditSkillDialog } from './add-edit-skill-dialog';

const skillStatusConfig = {
  locked: {
    icon: Lock,
    color: 'border-muted-foreground/30',
    bgColor: 'bg-muted/20',
    textColor: 'text-muted-foreground',
    progressColor: 'bg-muted-foreground/30',
  },
  in_progress: {
    icon: Zap,
    color: 'border-yellow-500/80',
    bgColor: 'bg-yellow-500/10',
    textColor: 'text-yellow-500',
    progressColor: 'bg-yellow-500',
  },
  unlocked: {
    icon: Unlock,
    color: 'border-green-500/80',
    bgColor: 'bg-green-500/10',
    textColor: 'text-green-500',
    progressColor: 'bg-green-500',
  },
};

const SkillCard = ({ skill, allSkills, onUpdate, onDelete, onIncrementCondition }: { skill: Skill; allSkills: Skill[]; onUpdate: (skill: Skill) => void; onDelete: (skillId: string) => void; onIncrementCondition: (skillId: string, conditionIndex: number) => void; }) => {
  const {
    icon: StatusIcon,
    color,
    bgColor,
    textColor,
  } = skillStatusConfig[skill.status];

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const dependenciesMet =
    !skill.dependencies ||
    skill.dependencies.every(depId =>
      allSkills.find(s => s.id === depId)?.status === 'unlocked'
    );
  
  const isLockedByDependency = skill.status === 'locked' && !dependenciesMet;

  return (
    <Card
      className={cn(
        'shadow-lg border-l-4 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1 group',
        isLockedByDependency ? 'opacity-60 bg-muted/30' : bgColor,
        color
      )}
    >
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2.5 font-bold text-card-foreground">
            {skill.name}
          </span>
          <div className="flex items-center gap-1">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Settings2 className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <AddEditSkillDialog
                  skill={skill}
                  onSave={onUpdate}
                  onClose={() => setIsDialogOpen(false)}
                  existingSkillNames={allSkills.map(s => s.name)}
                />
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="icon" onClick={() => onDelete(skill.id)} className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                <Trash2 className="h-4 w-4" />
            </Button>
            <div className={cn('flex items-center gap-1.5 text-sm font-semibold', textColor)}>
                <StatusIcon className="h-5 w-5" />
            </div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground min-h-[40px]">
          {skill.description}
        </p>

        {isLockedByDependency && (
             <div className="text-xs text-destructive font-semibold p-2 bg-destructive/10 rounded-md">
                 Requires:{' '}
                 {skill.dependencies
                     ?.map(depId => allSkills.find(s => s.id === depId)?.name)
                     .join(', ')}
             </div>
        )}

        <div className="space-y-3">
          {skill.conditions.map((condition, index) => {
            const progress = (condition.current / condition.target) * 100;
            return (
              <div key={index}>
                <div className="text-xs font-medium text-muted-foreground mb-1 flex justify-between items-center">
                  <span>{condition.description}</span>
                  <div className="flex items-center gap-2">
                    <span>
                      {condition.current} / {condition.target}
                    </span>
                     <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 text-green-500 hover:bg-green-500/10"
                        onClick={() => onIncrementCondition(skill.id, index)}
                        disabled={condition.current >= condition.target || skill.status === 'unlocked'}
                      >
                        <PlusCircle className="h-4 w-4" />
                      </Button>
                  </div>
                </div>
                <Progress value={progress} indicatorClassName={cn(skillStatusConfig[skill.status].progressColor)} />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <Trophy className="h-4 w-4" />
                <span>{skill.reward.skillPoints || 0} Points</span>
                {skill.reward.badge && <span>+ "{skill.reward.badge}" Badge</span>}
            </div>
             {skill.level && (
                 <span className="text-xs font-bold text-foreground px-2 py-1 rounded-full bg-background/50">
                     {skill.level}
                 </span>
            )}
        </div>
      </CardContent>
    </Card>
  );
};

interface SkillTreeProps {
  skills: Skill[];
  addSkill: (newSkill: Omit<Skill, 'id' | 'status' | 'conditions'> & { conditions: Omit<Skill['conditions'][0], 'current'>[] }) => void;
  updateSkill: (skill: Skill) => void;
  deleteSkill: (skillId: string) => void;
  existingSkillNames: string[];
  onIncrementCondition: (skillId: string, conditionIndex: number) => void;
}

export function SkillTree({ skills, addSkill, updateSkill, deleteSkill, existingSkillNames, onIncrementCondition }: SkillTreeProps) {
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  return (
    <div className="space-y-6">
      <Card className="shadow-xl border-l-4 border-purple-500 bg-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-xl font-bold text-card-foreground">
            <span className="flex items-center gap-2">
                <GitBranch className="h-6 w-6 text-purple-500" />
                Skill Progression
            </span>
             <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add New Skill
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <AddEditSkillDialog 
                        onSave={(newSkillData) => {
                            const newSkill = newSkillData as Omit<Skill, 'id' | 'status' | 'conditions'> & { conditions: Omit<Skill['conditions'][0], 'current'>[] };
                            addSkill(newSkill);
                            setIsAddDialogOpen(false);
                        }}
                        onClose={() => setIsAddDialogOpen(false)}
                        existingSkillNames={existingSkillNames}
                    />
                </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Unlock new skills and earn rewards by completing goals and tasks. Your journey to mastery starts here!
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {skills.map(skill => (
          <SkillCard 
            key={skill.id} 
            skill={skill} 
            allSkills={skills}
            onUpdate={updateSkill}
            onDelete={deleteSkill}
            onIncrementCondition={onIncrementCondition}
            />
        ))}
      </div>
    </div>
  );
}
