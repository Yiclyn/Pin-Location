// content.js 最终版

// --- 1. 核心定位函数：用于返回功能 ---

/**
 * 尝试生成一个稳定、唯一的 CSS Selector 来定位元素的函数。
 * 作用：用于在“返回”时定位元素。
 */
function getElementSelector(element) { 
    if (element.id) {
        return '#' + element.id;
    }

    const path = [];
    while (element.parentNode) {
        let selector = element.tagName.toLowerCase();
        
        if (element.className) {
            selector += '.' + element.className.trim().split(/\s+/).join('.');
        }

        let sib = element, nth = 1;
        while (sib = sib.previousElementSibling) {
            if (sib.tagName.toLowerCase() === element.tagName.toLowerCase()) {
                nth++;
            }
        }

        if (nth > 1) {
            selector += `:nth-of-type(${nth})`;
        }

        path.unshift(selector);
        element = element.parentNode;
    }
    return path.join(' > ');
}

/**
 * 获取选中文本所在元素的稳定定位信息。
 * 作用：在 Popup 动态注入 Content Script 时，需要这些函数。
 */
function getPinLocation() { 
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return null;
    }

    const range = selection.getRangeAt(0);
    const container = range.startContainer; 
    const targetElement = container.nodeType === 3 ? container.parentNode : container;
    const offset = range.startOffset;
    const selector = getElementSelector(targetElement);

    if (selector) {
        return {
            selector: selector,
            offset: offset,
            textContent: targetElement.textContent.substring(offset, offset + 50)
        };
    }

    return null;
}


// --- 2. 统一的消息监听器：只处理“返回”命令 ---

const PIN_STORAGE_KEY = 'positionPinData'; // 存储键名

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
    // 接收来自 Popup (popup.js) 的“返回”命令
    if (request.action === "RETURN_TO_PIN") {
        const url = window.location.href;
        
        chrome.storage.local.get(PIN_STORAGE_KEY, (result) => {
            const allPins = result[PIN_STORAGE_KEY] || {};
            const pinData = allPins[url];
            
            if (!pinData) {
                // 当前页面没有钉子
                sendResponse({ status: "NO_PIN_SAVED" });
                return;
            }

            // 1. 使用保存的 Selector 查找元素
            const targetElement = document.querySelector(pinData.selector);
            
            if (targetElement) {
                // 2. 找到元素后，执行滚动
                targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                sendResponse({ status: "PIN_FOUND" });
            } else {
                // 元素未找到，可能是网页结构变了
                console.error("位置钉错误：无法通过保存的 Selector 找到元素。");
                sendResponse({ status: "PIN_NOT_FOUND" });
            }
        });

        // 重要的：返回 true 以异步调用 sendResponse
        return true; 
    }
    
    // 不再处理 SHOW_PIN_SUCCESS_ALERT 和 SHOW_PIN_FAIL_ALERT 消息。
    // 因为提示功能已交给 background.js 动态注入的 alert 脚本处理。
});