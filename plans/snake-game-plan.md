# 贪吃蛇游戏 - 实现计划

## 概述
使用纯 HTML + CSS + JavaScript 实现经典贪吃蛇游戏，无需任何外部框架或库。

## 文件结构
```
myGame/
├── index.html      # 游戏入口页面
├── style.css       # 样式文件
├── script.js       # 游戏逻辑
└── plans/
    └── snake-game-plan.md  # 本计划文件
```

## 详细实现方案

### 1. index.html - 页面结构
- 使用语义化 HTML5 结构
- 包含一个 `<canvas>` 元素用于渲染游戏画面
- 包含得分显示区域（`<div id="score">`）
- 包含游戏结束提示和重新开始按钮
- 引入 `style.css` 和 `script.js`

### 2. style.css - 样式设计
- **整体风格**：深色背景（`#1a1a2e` 或类似深色），现代简约
- **布局**：Flexbox 居中布局
- **Canvas**：带圆角、阴影和边框
- **蛇的颜色**：亮绿色（`#00ff88`），带渐变效果
- **食物颜色**：红色/橙色，带发光效果
- **文字**：白色/浅色，使用现代字体
- **按钮**：悬停效果，圆角设计
- **响应式**：适配不同屏幕尺寸

### 3. script.js - 游戏逻辑

#### 核心数据结构
- `snake`: 数组，存储蛇身每个格子的坐标 `{x, y}`
- `food`: 对象，存储食物坐标 `{x, y}`
- `direction`: 当前移动方向 `'UP' | 'DOWN' | 'LEFT' | 'RIGHT'`
- `nextDirection`: 下一次移动方向（用于防抖）
- `score`: 当前得分
- `gameOver`: 游戏是否结束
- `gameLoop`: 游戏循环定时器 ID

#### 核心功能模块

| 模块 | 功能描述 |
|------|---------|
| 初始化 | 设置网格大小、初始蛇位置、生成第一个食物 |
| 蛇移动 | 按方向移动蛇头，蛇身跟随，处理边界碰撞 |
| 食物生成 | 在空白位置随机生成食物 |
| 碰撞检测 | 检测撞墙、撞自身、吃到食物 |
| 得分更新 | 吃到食物 +10 分，更新 UI |
| 游戏循环 | 使用 `setInterval` 或 `requestAnimationFrame` 驱动 |
| 键盘控制 | 监听方向键（↑↓←→）和 WASD |
| 游戏结束 | 显示结束画面，展示最终得分，提供重新开始按钮 |
| 渲染 | 使用 Canvas API 绘制蛇、食物、网格 |

#### 游戏规则
- 蛇初始长度为 3，位于画面中央附近
- 蛇每吃到 1 个食物，长度 +1，得分 +10
- 蛇撞到墙壁 → 游戏结束
- 蛇撞到自己身体 → 游戏结束
- 游戏速度：每 150ms 移动一格（可调整）

#### 控制逻辑
- 方向键控制移动方向
- 不能反向移动（例如向右时不能立即向左）
- 支持 WASD 作为备选控制键
- 空格键或回车键可重新开始

#### 渲染细节
- 绘制网格线（可选，增加视觉层次）
- 蛇身用绿色圆角方块，蛇头颜色稍亮
- 食物用红色圆形，带发光动画效果
- 得分显示在画布上方

## 数据流图

```mermaid
flowchart TD
    A[用户按方向键] --> B[更新 nextDirection]
    B --> C[游戏循环 tick]
    C --> D[移动蛇头]
    D --> E{碰撞检测}
    E -->|撞墙或撞自身| F[游戏结束]
    E -->|吃到食物| G[蛇身增长 + 得分 +10]
    E -->|正常移动| H[蛇身跟随]
    G --> I[生成新食物]
    H --> J[渲染画面]
    I --> J
    J --> C
    F --> K[显示 Game Over + 最终得分]
    K --> L[用户点击重新开始]
    L --> M[重置游戏状态]
    M --> C
```

## 交互流程

```mermaid
sequenceDiagram
    participant User as 用户
    participant Game as 游戏
    participant Canvas as 画布

    User->>Game: 打开页面
    Game->>Canvas: 初始化游戏画面
    Game->>Canvas: 绘制初始蛇和食物

    loop 游戏循环
        User->>Game: 按方向键
        Game->>Game: 更新方向
        Game->>Game: 移动蛇
        Game->>Game: 碰撞检测
        alt 吃到食物
            Game->>Game: 蛇增长 + 加分
            Game->>Game: 生成新食物
        else 撞墙或撞自身
            Game->>User: 显示 Game Over
            User->>Game: 点击重新开始
            Game->>Game: 重置
        end
        Game->>Canvas: 重新绘制画面
    end
```

## 实施步骤

1. 创建 `index.html` - 页面骨架
2. 创建 `style.css` - 完整样式
3. 创建 `script.js` - 完整游戏逻辑
4. 测试验证功能完整性
