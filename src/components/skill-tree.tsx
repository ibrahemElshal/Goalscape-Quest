// src/components/skill-tree.tsx
'use client';

import React from 'react';
import type { Skill } from '@/types/skill';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Lock, Unlock, Zap, Trophy, GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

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

const SkillCard = ({ skill, allSkills }: { skill: Skill; allSkills: Skill[] }) => {
  const {
    icon: StatusIcon,
    color,
    bgColor,
    textColor,
  } = skillStatusConfig[skill.status];

  const dependenciesMet =
    !skill.dependencies ||
    skill.dependencies.every(depId =>
      allSkills.find(s => s.id === depId)?.status === 'unlocked'
    );
  
  const isLockedByDependency = skill.status === 'locked' && !dependenciesMet;

  return (
    <Card
      className={cn(
        'shadow-lg border-l-4 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1',
        isLockedByDependency ? 'opacity-60 bg-muted/30' : bgColor,
        color
      )}
    >
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2.5 font-bold text-card-foreground">
            {skill.name}
          </span>
          <div className={cn('flex items-center gap-1.5 text-sm font-semibold', textColor)}>
            <StatusIcon className="h-5 w-5" />
            <span>{skill.status.replace('_', ' ')}</span>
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
                <div className="text-xs font-medium text-muted-foreground mb-1 flex justify-between">
                  <span>{condition.description}</span>
                  <span>
                    {condition.current} / {condition.target}
                  </span>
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
  setSkills: React.Dispatch<React.SetStateAction<Skill[]>>;
}

export function SkillTree({ skills, setSkills }: SkillTreeProps) {
  return (
    <div className="space-y-6">
      <Card className="shadow-xl border-l-4 border-purple-500 bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-bold text-card-foreground">
            <GitBranch className="h-6 w-6 text-purple-500" />
            Skill Progression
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
          <SkillCard key={skill.id} skill={skill} allSkills={skills} />
        ))}
      </div>
    </div>
  );
}
