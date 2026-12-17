import InfoPopover from "@mat3ra/cove/dist/mui/components/popover/info-popover";
import { Compute } from "@mat3ra/ive";
import Typography from "@mui/material/Typography";
import setClass from "classnames";
import React, { useEffect, useState } from "react";

import { asyncDeps } from "../state/asyncDeps";

export interface ComputeTabProps {
    className?: string;
    id?: string;
    role?: string;
    compute?: any;
    job?: any;
    editable?: boolean;
    showHeader?: boolean;
    showAdvancedOptions?: boolean;
    /* handlers */
    onUpdate: (compute: any) => void;
    /* compute */
    accountUsers: any[];
    accountUsersIsLoading: boolean;
    currentUser: any;
    currentAccount: any;
    clusters: any[];
}

const dollars = (value: number) => (value > 0 && value < 0.01 ? "< $0.01" : `$${value.toFixed(2)}`);

function JobEstimate({ job, compute }: Pick<ComputeTabProps, "job" | "compute">) {
    const [result, setResult] = useState<any>();
    useEffect(() => {
        let isStale = false;
        asyncDeps
            .estimateJob({ job: job.toJSON() })
            .catch(() => undefined)
            .then((response) => {
                if (!isStale) setResult(response);
            });
        return () => {
            isStale = true;
        };
        // `job` is a new object on every edit; only these compute fields change the price.
    }, [compute.cluster?.fqdn, compute.queue, compute.ppn, compute.nodes, compute.timeLimit]);
    if (!result) return null;
    const { estimate, price } = result;
    let figure = `no rate for queue ${price.queue}`;
    if (price.ratePerCoreHour !== null) {
        const most = `at most ${dollars(estimate.most)}`;
        figure = estimate.typical === null ? most : `~${dollars(estimate.typical)} (${most})`;
    }
    return (
        <Typography variant="body2">
            {estimate.label}: {figure}
            <InfoPopover iconSize="small">
                <span style={{ whiteSpace: "pre-wrap" }}>{estimate.note}</span>
            </InfoPopover>
        </Typography>
    );
}

export default function ComputeTab({
    className,
    id,
    role,
    compute,
    job,
    onUpdate,
    editable = false,
    clusters,
    showHeader = true,
    showAdvancedOptions,
    accountUsers,
    currentAccount,
    currentUser,
    accountUsersIsLoading,
}: ComputeTabProps) {
    return (
        <div className={setClass(className)} id={id} role={role}>
            <Compute
                compute={compute}
                job={job}
                user={currentUser}
                account={currentAccount}
                onUpdate={onUpdate}
                editable={editable}
                clusters={clusters}
                showHeader={showHeader}
                showAdvancedOptions={showAdvancedOptions}
                accountUsers={accountUsers}
                isAccountUsersLoading={accountUsersIsLoading}
            />
            {editable && <JobEstimate job={job} compute={compute} />}
        </div>
    );
}
