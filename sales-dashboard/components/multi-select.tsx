'use client';

import React, { useState } from 'react';
import { Check, ChevronsUpDown, CheckSquare, Square, MinusSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface MultiSelectProps {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  groups?: Record<string, string[]>;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = '请选择',
  groups,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);

  // 获取选项所属的组名
  const getOptionGroup = (option: string): string | null => {
    if (!groups) return null;
    for (const [groupName, items] of Object.entries(groups)) {
      if (items.includes(option)) {
        return groupName;
      }
    }
    return null;
  };

  const handleToggle = (value: string) => {
    const newSelected = selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value];
    onChange(newSelected);
  };

  const handleClear = () => {
    onChange([]);
  };

  const handleSelectAll = () => {
    onChange(options);
  };

  // 处理分类级别的全选/取消
  const handleGroupToggle = (groupItems: string[]) => {
    // 检查该分类下的所有项是否都已选中
    const allSelected = groupItems.every((item) => selected.includes(item));

    if (allSelected) {
      // 如果全部选中，则取消选中该分类的所有项
      const newSelected = selected.filter((item) => !groupItems.includes(item));
      onChange(newSelected);
    } else {
      // 如果未全部选中，则选中该分类的所有项
      const newSelected = [...new Set([...selected, ...groupItems])];
      onChange(newSelected);
    }
  };

  // 检查分类的选中状态
  const getGroupStatus = (groupItems: string[]): 'all' | 'partial' | 'none' => {
    const selectedCount = groupItems.filter((item) => selected.includes(item)).length;
    if (selectedCount === 0) return 'none';
    if (selectedCount === groupItems.length) return 'all';
    return 'partial';
  };

  // 获取分类状态图标
  const getGroupIcon = (status: 'all' | 'partial' | 'none') => {
    switch (status) {
      case 'all':
        return <CheckSquare className="h-4 w-4 text-primary" />;
      case 'partial':
        return <MinusSquare className="h-4 w-4 text-primary" />;
      case 'none':
        return <Square className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between h-auto py-2"
        >
          <div className="flex flex-wrap items-center gap-1">
            {selected.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              selected.slice(0, 3).map((item, index) => {
                const currentGroup = getOptionGroup(item);
                const prevItem = index > 0 ? selected[index - 1] : null;
                const prevGroup = prevItem ? getOptionGroup(prevItem) : null;
                const showDivider = index > 0 && currentGroup !== prevGroup;

                return (
                  <React.Fragment key={item}>
                    {showDivider && (
                      <div className="w-px h-4 bg-border mx-1" />
                    )}
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground text-xs font-medium"
                    >
                      {item}
                    </span>
                  </React.Fragment>
                );
              })
            )}
            {selected.length > 3 && (
              <span className="text-xs text-muted-foreground">
                +{selected.length - 3} 项
              </span>
            )}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-64 overflow-y-auto" align="start">
        <Command>
          <CommandInput placeholder="搜索指标..." />
          <CommandList>
            <CommandEmpty>没有找到指标</CommandEmpty>
            <div className="flex gap-2 p-2 border-b">
              <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                全选所有
              </Button>
              <Button variant="ghost" size="sm" onClick={handleClear}>
                清空所有
              </Button>
            </div>
            {groups ? (
              Object.entries(groups).map(([groupName, items]) => {
                const groupStatus = getGroupStatus(items);
                return (
                  <CommandGroup key={groupName}>
                    <div className="flex items-center gap-2 px-2 py-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {groupName}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => handleGroupToggle(items)}
                      >
                        {getGroupIcon(groupStatus)}
                        <span className="ml-1">
                          {groupStatus === 'all' ? '取消' : groupStatus === 'partial' ? '全选' : '全选'}
                        </span>
                      </Button>
                    </div>
                    {items.map((option) => {
                      const isSelected = selected.includes(option);
                      return (
                        <CommandItem
                          key={option}
                          value={option}
                          onSelect={() => handleToggle(option)}
                        >
                          <div
                            className={cn(
                              'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                              isSelected
                                ? 'bg-primary text-primary-foreground'
                                : 'opacity-50 [&_svg]:invisible'
                            )}
                          >
                            <Check className="h-3 w-3" />
                          </div>
                          {option}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                );
              })
            ) : (
              <CommandGroup>
                {options.map((option) => {
                  const isSelected = selected.includes(option);
                  return (
                    <CommandItem
                      key={option}
                      value={option}
                      onSelect={() => handleToggle(option)}
                    >
                      <div
                        className={cn(
                          'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'opacity-50 [&_svg]:invisible'
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </div>
                      {option}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
