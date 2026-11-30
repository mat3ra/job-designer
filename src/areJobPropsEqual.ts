interface JobMemoJob {
    id?: string;
    isInFinalStatus?: boolean;
    status?: string;
}

export interface JobMemoComparableProps {
    job?: JobMemoJob;
    index: number;
    isLoading?: boolean;
    material?: unknown;
    resultsProperties: unknown[];
    jobProperties: unknown[];
    unitEndpointsByFlowchartId?: unknown;
    unitOutput?: unknown;
}

/**
 * Memo comparator for `Job`: a job in a final status is immutable, so unrelated prop churn
 * (such as `renderGeneration` bumps) should not re-render it.
 */
export function areJobPropsEqual(
    previousProps: JobMemoComparableProps,
    nextProps: JobMemoComparableProps,
): boolean {
    return Boolean(
        nextProps.job &&
            previousProps.job &&
            nextProps.job.isInFinalStatus &&
            nextProps.job.id === previousProps.job.id &&
            nextProps.job.status === previousProps.job.status &&
            nextProps.index === previousProps.index &&
            nextProps.isLoading === previousProps.isLoading &&
            nextProps.material === previousProps.material &&
            nextProps.resultsProperties === previousProps.resultsProperties &&
            nextProps.jobProperties === previousProps.jobProperties &&
            nextProps.unitEndpointsByFlowchartId === previousProps.unitEndpointsByFlowchartId &&
            nextProps.unitOutput === previousProps.unitOutput,
    );
}
