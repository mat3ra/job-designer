import "./preloads";

import { Job } from "@mat3ra/jode";
import { Material } from "@mat3ra/made";
import { MaterialStandata } from "@mat3ra/standata";
import { WorkflowStandata } from "@mat3ra/standata/dist/js/workflow";
import { ThreeDEditor } from "@mat3ra/wave.js";
import { type OrderedMaterial, Workflow as WodeWorkflow } from "@mat3ra/wode";
import WorkIcon from "@mui/icons-material/AccountTree";
import DownloadIcon from "@mui/icons-material/Download";
import ScienceIcon from "@mui/icons-material/Science";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CssBaseline from "@mui/material/CssBaseline";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import React, { StrictMode, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import JobLocalReduxContainer from "../containers/JobLocalReduxContainer";
import { JobDesignerProvider } from "../JobDesignerContext";

const demoTheme = createTheme({
    palette: {
        mode: "dark",
        primary: { main: "#7c4dff" },
        secondary: { main: "#00e5ff" },
        background: { default: "#0d1117", paper: "#161b22" },
    },
    typography: { fontFamily: "'Inter', 'Roboto', sans-serif" },
});

function tryCreateWorkflow(json: any): WodeWorkflow | null {
    try {
        return new WodeWorkflow(json);
    } catch (e) {
        console.error("[job-designer standalone] WodeWorkflow construction failed:", e);
        return null;
    }
}

/** Material viewer using wave.js ThreeDEditor. */
function StandaloneMaterialViewer({ material }: { material: any }) {
    return (
        <Box sx={{ height: "calc(100vh - 200px)", minHeight: 500, width: "100%" }}>
            <ThreeDEditor material={material} isEditable={false} isStandalone={false} />
        </Box>
    );
}

function downloadJson(data: unknown, filename: string) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
}

function App() {
    const allWorkflowJsons = useMemo(() => new WorkflowStandata().getAll() ?? [], []);
    const [workflowIndex, setWorkflowIndex] = useState(0);
    const wodeWorkflow = useMemo(
        () =>
            tryCreateWorkflow(allWorkflowJsons[workflowIndex]) ??
            tryCreateWorkflow(allWorkflowJsons[0]),
        [workflowIndex, allWorkflowJsons],
    );

    const allMaterialJsons = useMemo(
        () =>
            (new MaterialStandata().getAll() ?? []).map((m: any, i: number) => ({
                _id: `standata-material-${i}`,
                ...m,
            })),
        [],
    );
    const [materialIndex, setMaterialIndex] = useState(() => {
        const idx = allMaterialJsons.findIndex((m: any) => /silicon|^si\b/i.test(m.name ?? ""));
        return idx >= 0 ? idx : 0;
    });
    // Cast once here rather than at each of this demo material's use sites: `OrderedMaterial`
    // adds set-membership methods (e.g. `getIndexByIdInOrderedSet`) that a bare `Material` lacks
    // and that the single-material demo path never calls.
    const selectedMaterial = useMemo(
        () => new Material(allMaterialJsons[materialIndex]) as unknown as OrderedMaterial,
        [materialIndex, allMaterialJsons],
    );

    const jobRef = useRef<InstanceType<typeof Job> | null>(null);

    const job = useMemo(() => {
        if (!wodeWorkflow || !selectedMaterial) return null;
        try {
            const matName =
                allMaterialJsons[materialIndex]?.formula ??
                allMaterialJsons[materialIndex]?.name ??
                "Material";
            const name = `${wodeWorkflow.name} — ${matName}`;
            // pre-submission status makes the header editable (name input + Save button),
            // matching how the webapp shows a new job - without it the demo header hides
            // the exact controls the designer is meant to demo.
            // `compute` and `_project` are required by jode's `JobEntity` (they come straight
            // from esse's job schema). The webapp always supplies them from the real project and
            // cluster defaults; the demo has neither, so it provides minimal stand-ins rather
            // than casting the requirement away.
            const newJob = new Job({
                name,
                status: "pre-submission",
                compute: { queue: "D", nodes: 1, ppn: 1, timeLimit: "01:00:00" },
                _project: { _id: "standalone-project", slug: "demo-project" },
            } as ConstructorParameters<typeof Job>[0]);
            newJob.setWorkflow(wodeWorkflow);
            newJob.setMaterial(selectedMaterial);

            return newJob;
        } catch (e) {
            console.error("[job-designer standalone] Job creation failed:", e);
            return null;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wodeWorkflow, selectedMaterial]);

    if (job) jobRef.current = job;

    const handleExportJson = () => {
        const jobInstance = jobRef.current;
        if (!jobInstance) return;
        const raw = jobInstance.toJSON();
        const name = jobInstance.name ?? "job";
        const safeFilename = `job-${name
            .replace(/[^a-z0-9_-]/gi, "_")
            .toLowerCase()}-${Date.now()}.json`;
        downloadJson(raw, safeFilename);
    };

    const designerKey = `${workflowIndex}-${materialIndex}`;

    if (!wodeWorkflow || !selectedMaterial || !job) {
        return (
            <Box
                sx={{
                    p: 4,
                }}
            >
                <Typography>Loading...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
            {/* ── TOP BAR: workflow + material selectors + Export JSON ── */}
            <Paper
                elevation={0}
                square
                sx={{
                    px: 2,
                    py: 1,
                    bgcolor: "background.paper",
                    borderBottom: "1px solid",
                    borderColor: "divider",
                }}
            >
                <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                        alignItems: "center",
                        flexWrap: "wrap",
                    }}
                >
                    {/* Workflow selector */}
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            alignItems: "center",
                        }}
                    >
                        <WorkIcon fontSize="small" sx={{ color: "primary.main", flexShrink: 0 }} />
                        <FormControl size="small" sx={{ minWidth: 280 }}>
                            <InputLabel id="workflow-select-label">Workflow</InputLabel>
                            <Select
                                labelId="workflow-select-label"
                                value={workflowIndex}
                                label="Workflow"
                                onChange={(e) => setWorkflowIndex(Number(e.target.value))}
                            >
                                {allWorkflowJsons.map((wf: any, i: number) => (
                                    <MenuItem key={i} value={i}>
                                        {wf?.name ?? `Workflow ${i + 1}`}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>

                    {/* Material selector */}
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            alignItems: "center",
                        }}
                    >
                        <ScienceIcon
                            fontSize="small"
                            sx={{ color: "secondary.main", flexShrink: 0 }}
                        />
                        <FormControl size="small" sx={{ minWidth: 240 }}>
                            <InputLabel id="material-select-label">Material</InputLabel>
                            <Select
                                labelId="material-select-label"
                                value={materialIndex}
                                label="Material"
                                onChange={(e) => setMaterialIndex(Number(e.target.value))}
                            >
                                {allMaterialJsons.map((mat: any, i: number) => (
                                    <MenuItem key={i} value={i}>
                                        {mat?.name ?? mat?.formula ?? `Material ${i + 1}`}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>

                    <Divider orientation="vertical" flexItem />

                    <Tooltip
                        title={`${allWorkflowJsons.length} workflows · ${allMaterialJsons.length} materials from standata`}
                    >
                        <Chip label="standata" size="small" variant="outlined" color="secondary" />
                    </Tooltip>

                    <Box sx={{ flexGrow: 1 }} />

                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<DownloadIcon />}
                        onClick={handleExportJson}
                        sx={{
                            borderColor: "rgba(124,77,255,0.5)",
                            color: "primary.main",
                            "&:hover": {
                                borderColor: "primary.main",
                                bgcolor: "rgba(124,77,255,0.08)",
                            },
                        }}
                    >
                        Export JSON
                    </Button>
                </Stack>
            </Paper>

            {/* ── JOB DESIGNER: EntityHeader + tabs ── */}
            <JobDesignerProvider deps={{ getRouteQueryTab: () => "workflow" }}>
                <JobLocalReduxContainer
                    key={designerKey}
                    job={job}
                    jobMaterials={[selectedMaterial]}
                    materials={[selectedMaterial]}
                    // `owner` and `slug` are not decoration: saving reads
                    // `project.owner.slug` / `project.slug` to build the post-save redirect
                    // (see `useJobDesignerState`'s saveJob, unchanged from the old jobSave
                    // reducer). The webapp always passes a real project entity; without them the
                    // demo threw "Cannot read properties of undefined (reading 'slug')" on
                    // every save.
                    project={{
                        name: "Demo Project",
                        _id: "standalone-project",
                        slug: "demo-project",
                        owner: { _id: "standalone-account", slug: "demo-account" },
                    }}
                    metaProperties={[]}
                    accountUsers={[]}
                    accountUsersIsLoading={false}
                    profile={{
                        user: { entity: { id: "1" } },
                        account: { entity: { id: "1" } },
                        personalAccount: { entity: { id: "1" } },
                    }}
                    publicAccount={{ entity: { id: "public" } }}
                    clusters={[]}
                    refreshMetaProperties={() => {}}
                    openSelectParentJobDialog={() => {}}
                    openAddMaterialsDialog={() => {}}
                    openSelectMaterialsDialog={() => {}}
                    openSelectWorkflowDialog={() => {}}
                    openDatasetUploadsDialog={() => {}}
                    workflowDialogs={{
                        pseudoUploadReduxDialog: [() => {}, () => {}, () => {}],
                        unitTypeReduxDialog: [() => {}, () => {}, () => {}],
                    }}
                    templates={[]}
                    resultsProperties={[]}
                    jobProperties={[]}
                    createMetaProperty={async () => undefined}
                    fetchMaterials={async () => []}
                    loadWorkflowEntityById={async () => undefined}
                    MaterialViewerComponent={StandaloneMaterialViewer}
                />
            </JobDesignerProvider>
        </Box>
    );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element not found");
createRoot(rootElement).render(
    <StrictMode>
        <ThemeProvider theme={demoTheme}>
            <CssBaseline />
            <App />
        </ThemeProvider>
    </StrictMode>,
);
