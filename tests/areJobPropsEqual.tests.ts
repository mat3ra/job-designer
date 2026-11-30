/* eslint-disable @typescript-eslint/no-floating-promises */
import assert from "node:assert";
import test from "node:test";

import { type JobMemoComparableProps, areJobPropsEqual } from "../src/areJobPropsEqual";

const finishedJob = { id: "job-1", isInFinalStatus: true, status: "finished" };
const baseProps: JobMemoComparableProps = {
    job: finishedJob,
    index: 0,
    isLoading: false,
    material: { id: "material-1" },
    resultsProperties: [],
    jobProperties: [],
    unitEndpointsByFlowchartId: {},
    unitOutput: { data: {} },
};

test("skips re-render for a finished job when all compared props are unchanged", () => {
    const nextProps: JobMemoComparableProps = { ...baseProps };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), true);
});

test("re-renders a finished job when resultsProperties arrive after mount", () => {
    const nextProps: JobMemoComparableProps = {
        ...baseProps,
        resultsProperties: [{ name: "TDDFT - nwchem", results: [{ name: "spectrum" }] }],
    };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), false);
});

test("re-renders a finished job when jobProperties change", () => {
    const nextProps: JobMemoComparableProps = {
        ...baseProps,
        jobProperties: [{ data: { name: "fermi_energy" } }],
    };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), false);
});

test("re-renders a finished job when unitEndpointsByFlowchartId changes", () => {
    const nextProps: JobMemoComparableProps = {
        ...baseProps,
        unitEndpointsByFlowchartId: { "unit-1": { 0: [] } },
    };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), false);
});

test("re-renders when navigating directly between two different finished jobs", () => {
    const nextProps: JobMemoComparableProps = {
        ...baseProps,
        job: { id: "job-2", isInFinalStatus: true, status: "finished" },
    };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), false);
});

test("re-renders a finished job when material changes", () => {
    const nextProps: JobMemoComparableProps = {
        ...baseProps,
        material: { id: "material-2" },
    };

    assert.strictEqual(areJobPropsEqual(baseProps, nextProps), false);
});

test("re-renders a finished job when index, isLoading, or unitOutput changes", () => {
    assert.strictEqual(areJobPropsEqual(baseProps, { ...baseProps, index: 1 }), false);
    assert.strictEqual(areJobPropsEqual(baseProps, { ...baseProps, isLoading: true }), false);
    assert.strictEqual(
        areJobPropsEqual(baseProps, { ...baseProps, unitOutput: { data: { u1: { 0: "ok" } } } }),
        false,
    );
});

test("always re-renders when the job is not in a final status", () => {
    const activeJob = { id: "job-1", isInFinalStatus: false, status: "active" };
    const activeProps: JobMemoComparableProps = { ...baseProps, job: activeJob };

    assert.strictEqual(areJobPropsEqual(activeProps, { ...activeProps }), false);
});
