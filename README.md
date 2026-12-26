# 没烦恼

早餐吃什么，没烦恼。可安装到手机桌面的网页应用（PWA）。它预测下一顿早餐，把实际吃的记录到这个仓库，再用这些记录自动优化模型。用户不需要登录。

## 三个页面

- **早餐**：显示最可能的早餐和第二可能的早餐，也可以自己输入。
- **数据库**：每天的记录，以及不重复的早餐名称。
- **设置**：使用哪段时间的记录、重复惩罚率、习惯与平滑的比例，并显示这组设置的准确度。

早餐目录在 `dishes.js`，共 46 类。所有糕点算一类，所有印度煎饼算一类；输入“咖喱角”或 “roti telur” 会自动归入对应的类别。修改名称后运行 `node tools/build-menu.mjs`。

## 运作方式

1. 用户点选吃了什么，记录写入 `data/breakfast.json`。
2. 这次提交会触发 **自动优化模型** 工作流，运行 `model/tune.py`。
3. 最佳参数和成绩写入 `data/model.json`，应用下次预测时使用。

离线时，更改先存在设备上，恢复网络后自动同步。

## 开启 GitHub 记录

网页是公开的，所以不能把 GitHub 令牌写在网页里。需要先创建一个[细粒度令牌](https://github.com/settings/personal-access-tokens/new)，只授权这个仓库，**Contents** 设为 **Read and write**。然后二选一：

**A. 所有用户免登录（推荐）**：用 Supabase 函数代为写入。

1. 在 Supabase 新建名为 `record` 的 Edge Function，贴上 `supabase/functions/record/index.ts`，并关闭 JWT 验证。
2. 设置 Secrets：`GITHUB_TOKEN`（令牌）、`GITHUB_REPO`（`UQ-ZhiYao/breakfast-forecast`）、`SITE_ORIGIN`（`https://uq-zhiyao.github.io`）。
3. 把函数网址填入 `config.js` 的 `RECORDER`。

**B. 只在自己的设备上记录**：打开网址并在末尾加上 `#setup`，填入令牌一次即可。

两者都没设置时，记录只保存在用户自己的设备上。

所有用户共用同一份早餐记录，每天一条。仓库是公开的，记录也是公开的。请勿把令牌提交到仓库。

## 模型

    habit = 某款早餐在所选时间内的占比
    base  = (1 - smooth) * habit + smooth / 早餐种类数
    score = base * (1 - eta * gamma ^ 距离上次吃的天数)

这是 `model/original_mds.py` 的原公式，只是把 `eps` 改写成“习惯与平滑”的比例 `smooth`；测试会核对两者结果一致。另外加了 `window`（使用多少天的记录）和 `weekday`（星期几的影响）。`eta` 小于 0 表示喜欢连着吃同一款。

自动优化会比较约 1,700 种组合，每一天都只用之前的记录来预测。记满 19 天，并且比默认设置更准，才会启用。用户在设置页手动调整时，只影响自己的设备。

## 本地运行

    python -m http.server 8000
    python -m unittest discover tests    # 需要 Node
    python model/tune.py

字体：Sansita、Asap、ZCOOL KuaiLe，均为 SIL Open Font License。
