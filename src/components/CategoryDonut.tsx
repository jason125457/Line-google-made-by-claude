import React, { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Filter, X } from 'lucide-react';
import { Transaction } from '../types/finance';
import { palette, categoryColor } from '../theme/tokens';

interface CategoryDonutProps {
  transactions: Transaction[];
  selectedMonth: string;
  selectedCategory?: string;
  onCategoryClick?: (category: string) => void;
}

/** Category share of the selected month (or all months); clicking a category filters the list below. */
export const CategoryDonut: React.FC<CategoryDonutProps> = ({
  transactions,
  selectedMonth,
  selectedCategory,
  onCategoryClick,
}) => {
  const filteredTransactions = useMemo(() => {
    return selectedMonth ? transactions.filter(t => t.month === selectedMonth) : transactions;
  }, [transactions, selectedMonth]);

  const { categoryData, totalCategoryExpense } = useMemo(() => {
    const categoryMap: Record<string, number> = {};
    let total = 0;

    filteredTransactions.forEach(t => {
      const cat = t.category || '雜支';
      categoryMap[cat] = (categoryMap[cat] || 0) + t.amount;
      total += t.amount;
    });

    const data = Object.entries(categoryMap)
      .map(([name, value]) => ({
        name,
        value: Math.round(value),
        percentage: total > 0 ? ((value / total) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.value - a.value);

    return { categoryData: data, totalCategoryExpense: total };
  }, [filteredTransactions]);

  return (
      <div className="fintech-card h-full p-4 sm:p-6 flex flex-col justify-between min-w-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight shrink-0">支出分類</h3>
            {selectedCategory && selectedCategory !== 'all' && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 flex items-center gap-1 truncate">
                <span className="truncate">{selectedCategory}</span>
                <button
                  onClick={() => onCategoryClick && onCategoryClick(selectedCategory)}
                  className="-mr-1 p-0.5 rounded-full hover:bg-indigo-100 shrink-0"
                  aria-label={`取消「${selectedCategory}」類別篩選`}
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-slate-400 shrink-0">
            {selectedMonth ? `${selectedMonth.slice(5)} 月` : '全部月份'}
          </span>
        </div>

        {/* Donut & Vertical List Split Container */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 my-auto min-w-0 w-full">
          {/* Donut with Center Text */}
          <div className="relative w-40 h-40 sm:w-44 sm:h-44 shrink-0 flex items-center justify-center mx-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                  onClick={(entry) => onCategoryClick && onCategoryClick(entry.name)}
                  className="cursor-pointer"
                >
                  {categoryData.map((entry) => {
                    const color = categoryColor(entry.name);
                    const isSelected = selectedCategory === entry.name;
                    return (
                      <Cell
                        key={`cell-${entry.name}`}
                        fill={color}
                        stroke={isSelected ? palette.ink : palette.surface}
                        strokeWidth={isSelected ? 3 : 1.5}
                        opacity={selectedCategory && selectedCategory !== 'all' && !isSelected ? 0.4 : 1}
                      />
                    );
                  })}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Center Absolute Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] font-bold text-slate-400 tracking-tight uppercase">
                總支出
              </span>
              <span className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight tabular-nums">
                NT$ {(totalCategoryExpense / 1000).toFixed(1)}k
              </span>
            </div>
          </div>

          {/* Vertical Clean Category List (Matching Reference Image) */}
          <div className="w-full sm:flex-1 space-y-2.5">
            {categoryData.length > 0 ? (
              categoryData.map((cat) => {
                const color = categoryColor(cat.name);
                const isSelected = selectedCategory === cat.name;

                return (
                  <button
                    key={cat.name}
                    onClick={() => onCategoryClick && onCategoryClick(cat.name)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-all ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className={`font-semibold whitespace-nowrap ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        {cat.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 tabular-nums whitespace-nowrap">
                      <span className={`text-[11px] font-bold ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                        {cat.percentage}%
                      </span>
                      <span className={`font-bold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        NT$ {cat.value.toLocaleString()}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-6 text-center text-xs text-slate-400 font-medium">
                本月尚無消費分類紀錄
              </div>
            )}
          </div>
        </div>

        {/* Footer tip */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <span className="text-[11px]">共 {categoryData.length} 種分類支出</span>
          <span className="text-[11px] text-teal-700 font-semibold flex items-center gap-1">
            <Filter className="w-3 h-3" />
            點擊任一類別可即時篩選
          </span>
        </div>
      </div>
  );
};
