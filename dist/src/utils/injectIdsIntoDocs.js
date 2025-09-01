/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
/**
 * Injects a unique `docId` into each document if it doesn't already exist.
 *
 * @param docs - The input list of documents to process.
 * @param prefix - Optional prefix for generated docIds (default: 'doc').
 * @returns An array of documents with guaranteed `docId` fields.
 */
export function injectIdsIntoDocs(docs, prefix = "doc") {
    return docs.map((doc, index) => {
        const docId = doc.docId ?? `${prefix}-${index + 1}`; // nullish coalescing
        console.log(`[injectIdsIntoDocs] Injected docId: ${docId}`);
        return {
            ...doc,
            docId,
        };
    });
}
