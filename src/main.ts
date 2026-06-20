// ============================================================
// main.ts —— 启动：注册屏幕 → show("title")
// ============================================================
import './styles/main.css';
import 'animate.css';

import { register, show } from './ui/screens';
import { titleScreen } from './ui/title';
import { storyScreen } from './ui/story';
import { battleScreen } from './ui/battle';
import { rewardScreen } from './ui/reward';
import { purifyScreen } from './ui/purify';
import { resultScreen } from './ui/result';

// 注册所有屏幕
register('title', titleScreen);
register('story', storyScreen);
register('battle', battleScreen);
register('reward', rewardScreen);
register('purify', purifyScreen);
register('result', resultScreen);

// 进入标题屏
show('title');
