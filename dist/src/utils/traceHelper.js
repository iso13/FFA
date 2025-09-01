// src/utils/traceHelper.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
// SPDX-License-Identifier: BSL-1.1
import { trace, SpanStatusCode, context, ROOT_CONTEXT, } from "@opentelemetry/api";
const tracer = trace.getTracer("cucumber-playwright");
export async function withSpan(name, fn, attributes = {}, parentSpan) {
    const ctx = parentSpan
        ? trace.setSpan(context.active(), parentSpan)
        : (context.active() ?? ROOT_CONTEXT);
    return await context.with(ctx, async () => {
        const span = tracer.startSpan(name, {
            attributes,
        });
        try {
            const result = await fn(span);
            span.setStatus({ code: SpanStatusCode.OK });
            return result;
        }
        catch (error) {
            span.recordException(error);
            span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
            throw error;
        }
        finally {
            span.end();
        }
    });
}
