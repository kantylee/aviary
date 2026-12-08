# 鸚鵡鳥舍 Aviary

打開網頁就能養一整群吵鬧又可愛的鸚鵡。電腦顯示熱帶樹冠或澳洲晨曦的立體鳥舍，手機掃碼則變成 3D 堅果罐與互動道具箱——可以倒零食、按節拍搖銅鈴、伸手給牠們撓頭，甚至開細霧讓小太陽衝去浴盆洗澡。

- 線上試玩：https://aviary.kantylee.workers.dev/
- 手機道具箱：https://aviary.kantylee.workers.dev/jar
- 備用入口（GitHub Pages）：https://kantylee.github.io/aviary/

## 裡面有什麼好玩的

- **9 種各有脾氣的鸚鵡**：會吹雙音口哨的玄鳳、興奮會抖毛撒嬌的和尚、愛原地彈跳與倒掛盪鞦韆的凱克、最愛洗澎澎的小太陽、愛互相理毛的虎皮、聽到音樂就全開冠毛的葵花鳳頭、會單腳抓核桃咬開的琉璃金剛、喜歡貼在一起冒心心的牡丹，以及愛歪頭學舌的非洲灰鸚。
- **真實物理盪鞦韆與垂藤**：鞦韆掛在 Verlet 彈性吊繩上，鳥兒飛上去時橫桿會往下沉一下再晃動回穩；頂部幾條樹冠垂藤也會在鳥飛過、搖鈴或噴霧時跟著擺動。
- **4 種主要互動**：
  - **倒堅果零食**：5 款零食包含帶殼葵花籽、小米穗、鮮果、帶殼核桃與玉米粒，嗑完會掉碎殼。
  - **搖銅鈴開派對**：按空白鍵或搖動手機打出節拍，系統會抓出 BPM 讓全場一起點頭搖擺。
  - **撓頭變毛球**：用滑鼠或手機撓頭板輕掃鳥頭，牠們會瞇眼蓬成一顆圓毛球。
  - **日夜與花灑**：噴細霧會誘發鳥兒張翼抖水，關燈後大家會飛上高枝單腳睡覺。

## 怎麼跑起來

打開上面連結即可直接遊玩，沒連手機時也能用電腦內建的側邊 3D 道具箱抽屜體驗，支援中／英文即時切換。

想在本機改程式的話：

```bash
python3 server.py
```

## 同系列生態缸

[魚缸 Aquarium](https://github.com/kantylee/aquarium) · [爬蟲 Terrarium](https://github.com/kantylee/terrarium) · **鳥舍 Aviary** · [甲蟲 Beetle](https://github.com/kantylee/beetle) · [蝴蝶 Butterfly](https://github.com/kantylee/butterfly)
