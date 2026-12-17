/* eslint-disable @typescript-eslint/no-floating-promises */
import assert from "node:assert";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";

import { JobEstimate } from "../src/components/ComputeTab";
import { asyncDeps } from "../src/state/asyncDeps";

const result = {
    estimate: {
        label: "Estimate",
        typical: 12.4,
        most: 28.8,
        currency: "USD",
        note: "From past jobs of the same kind, not the charge.",
    },
    price: { cluster: "cluster-001", queue: "OF", ratePerCoreHour: 0.12, coresBilled: 60 },
    units: [],
};
const compute = {
    cluster: { fqdn: "cluster-001" },
    queue: "OF",
    ppn: 60,
    nodes: 1,
    timeLimit: "04:00:00",
};
const job = { toJSON: () => ({ compute }) };

/** No DOM in this runner: the component is driven through its lifecycle methods directly. */
function mount(props: { job: any; compute: any }) {
    const component = new JobEstimate(props);
    component.setState = (state: any) => {
        component.state = { ...component.state, ...state };
    };
    return component;
}

test("shows the typical and most estimate from estimateJob", async () => {
    asyncDeps.estimateJob = async () => result;
    const component = mount({ job, compute });

    await component.componentDidMount();

    assert.match(renderToStaticMarkup(component.render()), /Estimate: ~\$12 \(at most \$29\)/);
});

test("refetches the estimate when the time limit changes", async () => {
    const requests: any[] = [];
    asyncDeps.estimateJob = async (params) => {
        requests.push(params);
        return result;
    };
    const component = mount({ job, compute: { ...compute, timeLimit: "02:00:00" } });

    await component.componentDidUpdate(component.props);
    await component.componentDidUpdate({ job, compute });

    assert.strictEqual(requests.length, 1);
});
