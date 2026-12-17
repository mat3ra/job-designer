import { Compute } from "@mat3ra/ive";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import setClass from "classnames";
import React from "react";

import { asyncDeps, JobsEstimateResultData } from "../state/asyncDeps";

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

const dollars = (value: number) => value.toFixed(value < 10 ? 2 : 0);

const estimateInputs = ({ cluster, queue, ppn, nodes, timeLimit }: any) =>
    [cluster?.fqdn, queue, ppn, nodes, timeLimit].join();

type JobEstimateProps = Pick<ComputeTabProps, "job" | "compute">;

export class JobEstimate extends React.Component<
    JobEstimateProps,
    { result?: JobsEstimateResultData }
> {
    constructor(props: JobEstimateProps) {
        super(props);
        this.state = {};
    }

    componentDidMount() {
        return this.fetchEstimate();
    }

    async componentDidUpdate(previousProps: JobEstimateProps) {
        const { compute } = this.props;
        if (estimateInputs(previousProps.compute) !== estimateInputs(compute)) {
            await this.fetchEstimate();
        }
    }

    async fetchEstimate() {
        const { job } = this.props;
        this.setState({ result: await asyncDeps.estimateJob({ job: job.toJSON() }) });
    }

    render() {
        const { result } = this.state;
        if (!result) return null;
        const { estimate, price } = result;
        const figure = `~$${dollars(estimate.typical)} (at most $${dollars(estimate.most)})`;
        return (
            <Tooltip title={estimate.note}>
                <Typography variant="body2">
                    {estimate.label}:{" "}
                    {price.ratePerCoreHour === null ? `no rate for queue ${price.queue}` : figure}
                </Typography>
            </Tooltip>
        );
    }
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
