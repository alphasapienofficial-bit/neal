// Home's "Log calories": the Track Calories screen inside a tall sheet, with Explore Healthy Recipes below.
import React from 'react';
import { content } from '../../constants/content';
import { FoodScreen } from '../../screens/Food';
import { Sheet } from '../Sheet';

export function QuickCalSheet({ onClose, onRecipes }: { onClose: () => void; onRecipes: () => void }) {
  return (
    <Sheet tall onClose={onClose} title={content.quickCal.title}>
      {(close) => <FoodScreen mode="calories" add={0} bottom={0} embedded onRecipes={() => { close(); setTimeout(onRecipes, 260); }} />}
    </Sheet>
  );
}
