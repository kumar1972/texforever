
// ============================================================
// TEX FOREVER - SERVICE WORKER V30
// FULL OFFLINE + SAFE AUTO UPDATE + LOCAL FIRST
// ============================================================

"use strict";

// ============================================================
// VERSION
// ============================================================

const CACHE_VERSION = "v32";
const CACHE_NAME = "texforever-erp-" + CACHE_VERSION;
const APP_SHELL_CACHE = "texforever-shell-" + CACHE_VERSION;

// ============================================================
// ALL ERP FILES - ORIGINAL LIST PRESERVED
// ============================================================

const APP_SHELL = [
    "./book.html",
    "./config.js",
    "./dashboard.html",
    "./denting_editor.html",
    "./design_list.html",
    "./design_master.html",
    "./design_sheet_print.html",
    "./Despatch.html",
    "./dyeing_issue.html",
    "./dyeing_receive.html",
    "./folder.js",
    "./icon-192.png",
    "./icon-512.ico",
    "./icon-512.png",
    "./icon.png",
    "./icon/design_list.png",
    "./icon/design_master.png",
    "./icon/design_sheet_print.png",
    "./icon/Despatch.png",
    "./icon/dyeing_issue.png",
    "./icon/dyeing_receive.png",
    "./icon/invoice.png",
    "./icon/kora_yarn.png",
    "./icon/Party_Orders.png",
    "./icon/process_matrix.png",
    "./icon/report.png",
    "./icon/warp_entry.png",
    "./icon/warping.png",
    "./icon/washing.png",
    "./icon/weaving.png",
    "./icon/weaving_receive.png",
    "./icon/weft_entry.png",
    "./icon/yarn_calc.png",
    "./index.html",
    "./invoice.html",
    "./kora_yarn.html",
    "./manifest.json",
    "./Party_Orders.html",
    "./preload.js",
    "./printer.js",
    "./process_matrix.html",
    "./purchased bill.html",
    "./report.html",
    "./settings.html",
    "./style.css",
    "./sw.js",
    "./translator.js",
    "./warp_entry.html",
    "./warping.html",
    "./washing.html",
    "./weave_3d.html",
    "./weaving.html",
    "./weaving_receive.html",
    "./weft_entry.html",
    "./yarn_calc.html"
];

// ============================================================
// INSTALL - COMPLETE APP SHELL CACHE
// ============================================================

self.addEventListener("install", event => {

    console.log("TEXFOREVER V30 Installing...");

    event.waitUntil((async () => {

        const cache = await caches.open(APP_SHELL_CACHE);

        const failedFiles = [];

        for (const file of APP_SHELL) {

            try {

                const response = await fetch(file, {
                    cache: "reload"
                });

                if (response.ok && response.type === "basic") {

                    await cache.put(file, response);

                    console.log("Cached:", file);

                } else {

                    failedFiles.push(file);

                    console.warn("Cache failed:", file);
                }

            } catch (error) {

                failedFiles.push(file);

                console.warn("Offline cache failed:", file, error);
            }
        }

        // Do not activate a partially downloaded update.
        if (failedFiles.length > 0) {

            console.error("V30 incomplete. Missing files:", failedFiles);

            await caches.delete(APP_SHELL_CACHE);

            throw new Error("V30 installation incomplete");
        }

        console.log("TEXFOREVER V30 App Shell Ready");

        await self.skipWaiting();

    })());

});


// ============================================================
// ACTIVATE - SAFE OLD CACHE CLEANUP
// ============================================================

self.addEventListener("activate", event => {

    console.log("TEXFOREVER V30 Activated");

    event.waitUntil((async () => {

        const cacheNames = await caches.keys();

        await Promise.all(

            cacheNames.map(async name => {

                if (
                    name.startsWith("texforever-") &&
                    name !== CACHE_NAME &&
                    name !== APP_SHELL_CACHE
                ) {

                    console.log("Removing old cache:", name);

                    await caches.delete(name);
                }
            })

        );

        await self.clients.claim();

        console.log("TEXFOREVER V30 Ready");

    })());

});


// ============================================================
// CLOUD / API EXCLUSION
// ============================================================

function isCloudRequest(request) {

    const url = request.url.toLowerCase();

    return (
        url.includes("/api/") ||
        url.includes("supabase.co") ||
        url.includes("supabase.in")
    );
}


// ============================================================
// SAME ORIGIN
// ============================================================

function isSameOrigin(request) {

    try {

        return new URL(request.url).origin === self.location.origin;

    } catch (error) {

        return false;
    }
}


// ============================================================
// CACHE LOOKUP
// ============================================================

async function getCached(request) {

    // Latest copy (saved during online use) first, install-time copy second.
    const latest = await caches.open(CACHE_NAME);
    const shell = await caches.open(APP_SHELL_CACHE);

    return (await latest.match(request))
        || (await shell.match(request))
        || (await latest.match(request, { ignoreSearch: true }))
        || (await shell.match(request, { ignoreSearch: true }));
}


// Weak or dead internet: do not wait more than 4 seconds if a saved copy exists.
async function networkOrSaved(request, network) {

    const cached = await getCached(request);

    if (!cached) return network;

    return Promise.race([
        network.catch(() => cached),
        new Promise(resolve => setTimeout(() => resolve(cached), 4000))
    ]);
}


// ============================================================
// NAVIGATION - NETWORK FIRST
// ============================================================

async function handleNavigation(request) {

    try {

        const network = fetch(request, {
            cache: "no-cache"
        }).then(async response => {

        if (response && response.ok) {

            const cache = await caches.open(CACHE_NAME);

            await cache.put(request, response.clone());
        }

        return response;
        });

        return await networkOrSaved(request, network);

    } catch (error) {

        console.log("Offline navigation:", request.url);

        const cached = await getCached(request);

        if (cached) return cached;

        return new Response(
            "TEXFOREVER OFFLINE\n\nஇந்தப் பக்கம் இன்னும் Offline-ல் சேமிக்கப்படவில்லை. Internet ON செய்து ஒருமுறை திறக்கவும்.",
            {
                status: 503,
                headers: {
                    "Content-Type": "text/plain; charset=utf-8"
                }
            }
        );
    }
}


// ============================================================
// STATIC FILE - NETWORK FIRST + CACHE FALLBACK
// ============================================================

async function handleStaticRequest(request) {

    try {

        const network = fetch(request, {
            cache: "no-cache"
        }).then(async response => {

        if (
            response &&
            response.status === 200 &&
            response.type === "basic"
        ) {

            const cache = await caches.open(CACHE_NAME);

            await cache.put(request, response.clone());
        }

        return response;
        });

        return await networkOrSaved(request, network);

    } catch (error) {

        console.log("Offline resource:", request.url);

        const cached = await getCached(request);

        if (cached) return cached;

        return new Response("TEXFOREVER Offline Resource Not Cached", {
            status: 503
        });
    }
}


// ============================================================
// CDN CACHE
// ============================================================

function isCacheableCDN(request) {

    try {

        const host = new URL(request.url).hostname;

        return [
            "cdn.jsdelivr.net",
            "cdnjs.cloudflare.com",
            "fonts.googleapis.com",
            "fonts.gstatic.com",
            "www.gstatic.com"
        ].includes(host);

    } catch (error) {

        return false;
    }
}


async function handleCDN(request) {

    const cached = await caches.match(request);

    if (cached) {

        fetchAndUpdateCDN(request);

        return cached;
    }

    try {

        const response = await fetch(request);

        if (response && (response.ok || response.type === "opaque")) {

            const cache = await caches.open(CACHE_NAME);

            await cache.put(request, response.clone());
        }

        return response;

    } catch (error) {

        return new Response("CDN Resource Offline", {
            status: 503
        });
    }
}


async function fetchAndUpdateCDN(request) {

    try {

        const response = await fetch(request);

        if (response && (response.ok || response.type === "opaque")) {

            const cache = await caches.open(CACHE_NAME);

            await cache.put(request, response);
        }

    } catch (error) {

        console.log("CDN background update skipped");
    }
}


// ============================================================
// FETCH HANDLER
// ============================================================

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    if (!request.url.startsWith("http")) return;

    // Never cache cloud or database requests.
    if (isCloudRequest(request)) return;

    // External CDN resources.
    if (!isSameOrigin(request)) {

        if (isCacheableCDN(request)) {

            event.respondWith(handleCDN(request));
        }

        return;
    }

    // HTML pages.
    if (
        request.mode === "navigate" ||
        request.destination === "document"
    ) {

        event.respondWith(handleNavigation(request));

        return;
    }

    // CSS, JS, images and other static files.
    event.respondWith(handleStaticRequest(request));

});


// ============================================================
// MESSAGE HANDLER
// ============================================================

self.addEventListener("message", event => {

    if (!event.data) return;

    if (event.data.type === "SKIP_WAITING") {

        console.log("TEXFOREVER: Update requested");

        event.waitUntil(self.skipWaiting());
    }

    if (event.data.type === "CLEAR_TEXFOREVER_CACHE") {

        event.waitUntil((async () => {

            const names = await caches.keys();

            await Promise.all(

                names
                    .filter(name => name.startsWith("texforever-"))
                    .map(name => caches.delete(name))

            );

            console.log("TEXFOREVER caches cleared");

        })());
    }

});


// ============================================================
// ERROR HANDLING
// ============================================================

self.addEventListener("error", event => {

    console.error("TEXFOREVER SW Error:", event.error);

});


self.addEventListener("unhandledrejection", event => {

    console.error("TEXFOREVER SW Promise Error:", event.reason);

});


// ============================================================
// READY
// ============================================================

console.log(
    "TEXFOREVER SERVICE WORKER V30 READY:",
    CACHE_NAME
);
