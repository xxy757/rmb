# RMB 家庭账本

微信小程序项目，原型图位于 `原型图 .html`。

## 调试经验 / Debugging Patterns

### CSS: translateY(100%) 隐藏失效

**症状：** 用 `transform: translateY(100%)` 隐藏的底部弹窗/抽屉，在页面加载后仍然可见，遮挡了下方内容（如 tabbar）。

**根因：** CSS `translateY(100%)` 的百分比基准是**元素自身高度**。页面刚加载时，如果元素高度尚未被浏览器计算出来（常见于 `max-height` + 内容撑高的场景），此时高度为 0，`100% of 0 = 0`，`translateY(0)` 等于没移动，元素就留在了原位。

**修复模式：**
```css
/* 初始隐藏态 — 双重保险 */
.popup {
    transform: translateY(100%);
    visibility: hidden;       /* ← 兜底：防止 transform 失效时可见 */
    pointer-events: none;     /* ← 兜底：防止不可见状态下的误触 */
    transition: transform 0.3s, visibility 0s 0.3s; /* visibility 延迟切换 */
}
/* 展开态 */
.popup.show {
    transform: translateY(0);
    visibility: visible;
    pointer-events: auto;
    transition: transform 0.3s, visibility 0s 0s;
}
```

**适用范围：** 所有用 CSS transform 百分比做显隐动效的场景（底部弹窗、侧边抽屉、全屏遮罩等），都建议加 `visibility` 兜底。

### Chart.js: 隐藏容器中的 Canvas 渲染

**症状：** Chart.js 图表在 `display: none` 的父容器中初始化后，尺寸为 0，切到该页面时图表不显示。

**修复：** 不要在 `init()` 中预渲染所有页面的图表。只在页面 `display: block` 后，用 `requestAnimationFrame` 确保布局完成再 `new Chart()`。

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
