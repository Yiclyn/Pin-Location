// background.js

// 辅助函数：通过动态注入在网页上执行 alert 提示
function executeAlertScript(tabId, message) {
    chrome.scripting.executeScript({
        target: { tabId: tabId },
        function: (msg) => {
            alert(msg);
        },
        args: [message] // 将提示信息作为参数传递给 function
    });
}

// 确保 Service Worker 启动时就创建右键菜单
function createContextMenus() {
    // 移除所有旧菜单项，防止重复创建（可选，但更安全）
    chrome.contextMenus.removeAll(() => {
        // 创建新的菜单项
        chrome.contextMenus.create({
            id: "pinSelectedText",
            title: "📌 钉下位置",
            contexts: ["selection"] // 确保只在选中文字时显示
        }, () => {
            if (chrome.runtime.lastError) {
                // 仅在出现非重复ID错误时打印
                if (!chrome.runtime.lastError.message.includes("duplicate")) {
                    console.error("右键菜单创建错误:", chrome.runtime.lastError);
                }
            } else {
                // 成功创建菜单时打印日志
                console.log("右键菜单 '📌 钉下位置' 已成功创建。");
            }
        });
    });
}

// 监听页面安装或启动事件，确保创建菜单
chrome.runtime.onInstalled.addListener(createContextMenus);
// 每次 Service Worker 启动时也尝试创建（虽然 onInstalled 更常用）
createContextMenus();


// 监听右键菜单的点击事件
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "pinSelectedText" && tab.id) {
        console.log("1. 右键菜单点击事件触发，准备注入脚本。"); 
        
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['pinningLogic.js'] 
        }, (injectionResults) => {
            if (chrome.runtime.lastError) {
                 console.error("2. 注入脚本失败:", chrome.runtime.lastError.message); 
                 return;
            }
            
            console.log("3. 脚本注入成功，检查结果..."); 

            if (injectionResults && injectionResults[0] && injectionResults[0].result) {
                const pinData = injectionResults[0].result;
                
                if (pinData) {
                    console.log("4. 成功获取钉子数据:", pinData); 
                    const url = tab.url;
                    const PIN_STORAGE_KEY = 'positionPinData';
                    
                    chrome.storage.local.get(PIN_STORAGE_KEY, (result) => {
                        const allPins = result[PIN_STORAGE_KEY] || {};
                        allPins[url] = pinData;
                        
                        chrome.storage.local.set({ [PIN_STORAGE_KEY]: allPins }, () => {
                            console.log("5. 数据保存成功。发送成功提示...");
                            
                            // **最终修正：直接调用动态注入提示**
                            executeAlertScript(tab.id, '✅ 钉子已钉下！');
                        });
                    });
                } else {
                    console.warn("4. 未选中任何文本或定位失败。");
                    
                    // **最终修正：直接调用动态注入提示**
                    executeAlertScript(tab.id, '⚠️ 请先选择一段文本，然后再点击右键菜单的“钉下位置”。');
                }
            } else {
                console.error("3. 脚本执行返回空结果或未找到结果。", injectionResults); 
            }
        });
    }
});