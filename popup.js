document.addEventListener('DOMContentLoaded', function() {
    const returnPinButton = document.getElementById('returnPin');
    const statusMessage = document.getElementById('statusMessage');
    const currentTabId = null; // 存储当前 Tab ID

    // 尝试向 Content Script 发送消息
    function sendMessageToContentScript(tabId) {
        // 使用一个回调函数来检查是否有错误
        chrome.tabs.sendMessage(tabId, { action: "RETURN_TO_PIN" }, function(response) {
            
            // 检查是否有错误发生，尤其是连接错误
            if (chrome.runtime.lastError) {
                // ----------------------------------------------------
                // 核心修正点：Content Script 未连接！尝试动态注入
                // ----------------------------------------------------
                console.warn("Content Script 未连接，尝试动态注入以确保 Content Script 运行...");
                
                // 使用 scripting API 重新注入 content.js
                chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    files: ['content.js'] 
                }, () => {
                    if (chrome.runtime.lastError) {
                        // 即使动态注入也失败了，通常发生在 Chrome 内部页面
                        statusMessage.textContent = '❌ 无法连接到此页面。';
                        returnPinButton.disabled = false;
                        return;
                    }
                    // 注入成功后，再次尝试发送消息
                    console.log("Content Script 注入成功，重新发送 RETURN_TO_PIN 消息。");
                    sendMessageToContentScript(tabId);
                });
                return; // 退出当前函数，等待二次发送结果
            } 
            
            // ----------------------------------------------------
            // 消息已发送，处理 Content Script 的反馈
            // ----------------------------------------------------
            if (response && response.status === "PIN_FOUND") {
                statusMessage.textContent = '✅ 已成功返回钉子位置！';
            } else if (response && response.status === "NO_PIN_SAVED") {
                statusMessage.textContent = '📌 此页面没有已保存的钉子。';
            } else if (response && response.status === "PIN_NOT_FOUND") {
                 statusMessage.textContent = '⚠️ 无法找到钉子元素，页面结构可能已更改。';
            } else {
                statusMessage.textContent = '❓ 收到未知反馈。';
            }

            returnPinButton.disabled = false;
        });
    }

    // 监听按钮点击事件
    returnPinButton.addEventListener('click', function() {
        
        returnPinButton.disabled = true;
        statusMessage.textContent = '正在尝试返回...';
        
        // 获取当前活动的 Tab
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs.length === 0 || !tabs[0].id) {
                statusMessage.textContent = '❌ 无法获取当前 Tab 信息。';
                returnPinButton.disabled = false;
                return;
            }

            sendMessageToContentScript(tabs[0].id); // 调用核心发送函数
        });
    });
});