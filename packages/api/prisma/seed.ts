import { CollectionType, PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const departments = ["HR", "Finance", "IT", "Sales", "Operations"];

async function collection(name: string, type: CollectionType) {
  return db.collection.upsert({ where: { name }, update: {}, create: { name, type } });
}

async function main() {
  const allSystems = await collection("All Systems", "DEVICE");
  const allUsers = await collection("All Users", "USER");

  // 1. Default Client Settings Profile
  const defaultSettings = await db.clientSettingProfile.upsert({
    where: { name: "Default Client Setting" },
    update: {},
    create: {
      name: "Default Client Setting",
      policyPollIntervalMins: 60,
      hardwareInventoryIntervalDays: 7,
      isDefault: true,
    },
  });

  let nextResourceId = 16777220; // Real SCCM resource IDs start here

  for (let i = 1; i <= 50; i++) {
    const n = String(i).padStart(3, "0");
    const department = departments[(i - 1) % departments.length];

    const user = await db.user.upsert({
      where: { username: `user${n}` },
      update: {},
      create: { username: `user${n}`, fullName: `${department} User ${n}`, department },
    });

    // Make devices 1-40 discovered (have resourceId), 41-50 undiscovered (no resourceId)
    const isUndiscovered = i > 40;

    const device = await db.device.upsert({
      where: { name: `NT-WS-${n}` },
      update: {
        // Reset state so tests always start clean
        clientState: "NO_CLIENT",
        clientPushRequestedAt: null,
        clientInstalledAt: null,
        lastHeartbeatAt: null,
        resourceId: isUndiscovered ? null : (16777219 + i), // deterministic reset
      },
      create: {
        name: `NT-WS-${n}`,
        os: i % 5 === 0 ? "Windows 10 22H2" : "Windows 11 24H2",
        ipAddress: `10.10.1.${i + 10}`,
        primaryUserId: user.id,
        clientSettingsId: defaultSettings.id,
        resourceId: isUndiscovered ? null : nextResourceId++,
        clientState: "NO_CLIENT",
      },
    });

    await db.collectionMember.upsert({
      where: { collectionId_deviceId: { collectionId: allSystems.id, deviceId: device.id } },
      update: {},
      create: { collectionId: allSystems.id, deviceId: device.id },
    });
    await db.collectionMember.upsert({
      where: { collectionId_userId: { collectionId: allUsers.id, userId: user.id } },
      update: {},
      create: { collectionId: allUsers.id, userId: user.id },
    });
  }

  // 2. Site Systems (Management Point and Distribution Point)
  const mp = await db.siteSystem.upsert({
    where: { serverName: "mp.novatide.local" },
    update: {},
    create: { serverName: "mp.novatide.local", role: "MP" },
  });
  const dp = await db.siteSystem.upsert({
    where: { serverName: "dp.novatide.local" },
    update: {},
    create: { serverName: "dp.novatide.local", role: "DP" },
  });

  // 3. Boundary and Boundary Group
  const boundary = await db.boundary.upsert({
    where: { name: "Novatide HQ Subnet" },
    update: {},
    create: {
      name: "Novatide HQ Subnet",
      type: "IP_RANGE",
      valueStart: "10.0.0.0", 
      valueEnd: "10.255.255.255",
    },
  });

  const bg = await db.boundaryGroup.upsert({
    where: { name: "Novatide HQ" },
    update: {},
    create: { name: "Novatide HQ", description: "Default boundary group for HQ devices" },
  });

  // Link Boundary to Boundary Group
  await db.boundaryGroupMember.upsert({
    where: { boundaryGroupId_boundaryId: { boundaryGroupId: bg.id, boundaryId: boundary.id } },
    update: {},
    create: { boundaryGroupId: bg.id, boundaryId: boundary.id },
  });

  // Link Site Systems to Boundary Group (for content location)
  await db.siteSystemAssignment.upsert({
    where: { boundaryGroupId_siteSystemId: { boundaryGroupId: bg.id, siteSystemId: mp.id } },
    update: {},
    create: { boundaryGroupId: bg.id, siteSystemId: mp.id },
  });
  await db.siteSystemAssignment.upsert({
    where: { boundaryGroupId_siteSystemId: { boundaryGroupId: bg.id, siteSystemId: dp.id } },
    update: {},
    create: { boundaryGroupId: bg.id, siteSystemId: dp.id },
  });

  // 4. Discovery Methods
  await db.discoveryMethod.upsert({
    where: { name: "ActiveDirectorySystemDiscovery" },
    update: {},
    create: { name: "ActiveDirectorySystemDiscovery", enabled: true, intervalMins: 60 },
  });
  await db.discoveryMethod.upsert({
    where: { name: "HeartbeatDiscovery" },
    update: {},
    create: { name: "HeartbeatDiscovery", enabled: true, intervalMins: 60 },
  });

  // 5. P1 Fault Fixtures: demonstrable faults for testing
  // Fault 1: Device outside all boundaries (IP not in 10.0.0.0/8)
  await db.device.update({
    where: { name: "NT-WS-035" },
    data: { ipAddress: "192.168.1.35" },
  });

  // Fault 2: Client push account lacks local admin rights
  await db.device.update({
    where: { name: "NT-WS-036" },
    data: { pushAccessDenied: true },
  });

  // Fault 3: Agent offline (stale heartbeat, device appears inactive)
  // Simulate a heartbeat from 8 days ago (beyond the 7-day threshold)
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  await db.device.update({
    where: { name: "NT-WS-037" },
    data: {
      lastHeartbeatAt: eightDaysAgo,
      clientState: "ACTIVE", // But hasn't checked in for 8 days
      agentOffline: true,
    },
  });

  // 6. P2 built-in collections
  const allDesktopServer = await db.collection.upsert({
    where: { name: "All Desktop and Server Clients" },
    update: {},
    create: { name: "All Desktop and Server Clients", type: "DEVICE", limitingCollectionId: allSystems.id },
  });
  const hasQuery = await db.collectionRule.findFirst({
    where: { collectionId: allDesktopServer.id, ruleType: "QUERY" },
  });
  if (!hasQuery) {
    await db.collectionRule.create({
      data: {
        collectionId: allDesktopServer.id,
        ruleType: "QUERY",
        ruleValue: { join: "AND", conditions: [{ field: "clientState", operator: "notEquals", value: "NO_CLIENT" }] },
      },
    });
  }

    // 7. P2 Fault fixtures
  const allDesktop = await db.collection.findUnique({ where: { name: "All Desktop and Server Clients" } });
  if (allDesktop) {
    await db.collection.upsert({
      where: { name: "P2 Fault - Limiting Excludes" },
      update: {},
      create: {
        name: "P2 Fault - Limiting Excludes",
        type: "DEVICE",
        limitingCollectionId: allDesktop.id,
        rules: {
          create: [
            {
              ruleType: "QUERY",
              ruleValue: {
                join: "AND",
                conditions: [{ field: "name", operator: "startsWith", value: "NT-WS-041" }],
              },
            },
          ],
        },
      },
    });
  }

  // FIDELITY: unknown computers approximated by undiscovered devices until P6 PXE
  const allUnknown = await db.collection.upsert({
    where: { name: "All Unknown Computers" },
    update: {},
    create: { name: "All Unknown Computers", type: "DEVICE", limitingCollectionId: allSystems.id },
  });
  for (const d of await db.device.findMany({ where: { resourceId: null } })) {
    await db.collectionMember.upsert({
      where: { collectionId_deviceId: { collectionId: allUnknown.id, deviceId: d.id } },
      update: {},
      create: { collectionId: allUnknown.id, deviceId: d.id },
    });
  }

    // 8. P3 Applications and Deployments
  const app = await db.application.upsert({
    where: { name: "Notepad++" },
    update: {},
    create: {
      name: "Notepad++",
      description: "A free source code editor and Notepad replacement.",
    },
  });

  const content = await db.content.upsert({
    where: { name: "Notepad++ 7.8.6 Installer" },
    update: {},
    create: {
      name: "Notepad++ 7.8.6 Installer",
      version: "7.8.6",
      sizeBytes: 50_000_000, // 50MB for download simulation
    },
  });

  // Find or create the Deployment Type
  let dt = await db.deploymentType.findFirst({ where: { name: "Install Notepad++ Silent" } });
  if (!dt) {
    dt = await db.deploymentType.create({
      data: {
        applicationId: app.id,
        name: "Install Notepad++ Silent",
        installCommand: "npp.7.8.6.Installer.exe /S",
        uninstallCommand: "C:\\Program Files\\Notepad++\\uninstall.exe /S",
        detectionRule: { type: "file", path: "C:\\Program Files\\Notepad++\\notepad++.exe" },
        requirements: { os: ["Windows 10 22H2", "Windows 11 24H2"] },
        contentId: content.id,
      },
    });
  }

  // Distribute content to the DP
  await db.distributionPointContent.upsert({
    where: { contentId_siteSystemId: { contentId: content.id, siteSystemId: dp.id } },
    update: {},
    create: {
      contentId: content.id,
      siteSystemId: dp.id,
      status: "DISTRIBUTED",
      progress: 100,
    },
  });

  // Deploy to All Systems (Required, deadline in 1 hour)
  const deadline = new Date(Date.now() + 60 * 60 * 1000);
  await db.deployment.upsert({
    where: { name: "Install Notepad++ - All Systems" },
    update: {},
    create: {
      name: "Install Notepad++ - All Systems",
      applicationId: app.id,
      collectionId: allSystems.id,
      purpose: "REQUIRED",
      userNotification: "DISPLAY_SOFTWARE_CENTER_ONLY",
      deadline: deadline,
    },
  });

  // 9. P3 Fault Fixtures
  // Fault 1: Content not distributed to any DP
  const faultApp1 = await db.application.upsert({
    where: { name: "Fault - Missing Content" },
    update: {},
    create: { name: "Fault - Missing Content" },
  });
  const faultContent1 = await db.content.upsert({
    where: { name: "Fault Content 1" },
    update: {},
    create: { name: "Fault Content 1", version: "1.0", sizeBytes: 1000000 },
  });
  await db.deploymentType.upsert({
    where: { name: "Install Fault 1" }, // Note: name isn't unique globally, but unique enough for this seed
    update: {},
    create: {
      applicationId: faultApp1.id,
      name: "Install Fault 1",
      installCommand: "fault1.exe /S",
      detectionRule: { type: "file", path: "C:\\fault1.exe" },
      contentId: faultContent1.id,
    },
  });
  await db.deployment.upsert({
    where: { name: "Deploy Fault 1 - Missing Content" },
    update: {},
    create: {
      name: "Deploy Fault 1 - Missing Content",
      applicationId: faultApp1.id,
      collectionId: allSystems.id,
      purpose: "REQUIRED",
      deadline: new Date(Date.now() + 3600000),
    },
  });

  // Fault 2: Requirement not met (OS mismatch)
  const faultApp2 = await db.application.upsert({
    where: { name: "Fault - Requirement Not Met" },
    update: {},
    create: { name: "Fault - Requirement Not Met" },
  });
  const faultContent2 = await db.content.upsert({
    where: { name: "Fault Content 2" },
    update: {},
    create: { name: "Fault Content 2", version: "1.0", sizeBytes: 1000000 },
  });
  // Distribute this one so it passes the content check
  await db.distributionPointContent.upsert({
    where: { contentId_siteSystemId: { contentId: faultContent2.id, siteSystemId: dp.id } },
    update: {},
    create: { contentId: faultContent2.id, siteSystemId: dp.id, status: "DISTRIBUTED", progress: 100 },
  });
  await db.deploymentType.upsert({
    where: { name: "Install Fault 2" },
    update: {},
    create: {
      applicationId: faultApp2.id,
      name: "Install Fault 2",
      installCommand: "fault2.exe /S",
      detectionRule: { type: "file", path: "C:\\fault2.exe" },
      requirements: { os: ["Windows 7"] }, // No device has this
      contentId: faultContent2.id,
    },
  });
  await db.deployment.upsert({
    where: { name: "Deploy Fault 2 - Requirement Not Met" },
    update: {},
    create: {
      name: "Deploy Fault 2 - Requirement Not Met",
      applicationId: faultApp2.id,
      collectionId: allSystems.id,
      purpose: "REQUIRED",
      deadline: new Date(Date.now() + 3600000),
    },
  });


  // 10. P4 Update Catalogue
  const updates = [
    { kb: "KB5034441", title: "Windows RE Update for Windows 11", class: "SecurityUpdates", sev: "Critical", daysAgo: 10 },
    { kb: "KB5034123", title: "2024-01 Security Update for Windows 11", class: "SecurityUpdates", sev: "Critical", daysAgo: 20 },
    { kb: "KB5034204", title: "Servicing Stack Update for Windows 11", class: "UpdateRollups", sev: "Important", daysAgo: 5 },
    { kb: "KB5033372", title: "Adobe Flash Player Security Update", class: "SecurityUpdates", sev: "Critical", daysAgo: 100 }, // Old
  ];

  for (const u of updates) {
    await db.update.upsert({
      where: { kbArticleId: u.kb },
      update: {},
      create: {
        kbArticleId: u.kb,
        title: u.title,
        classification: u.class as any,
        severity: u.sev as any,
        releaseDate: new Date(Date.now() - u.daysAgo * 24 * 60 * 60 * 1000),
        sizeBytes: 50_000_000 + Math.random() * 100_000_000,
        synced: false,
      },
    });
  }

  // Default ADR
  await db.automaticDeploymentRule.upsert({
    where: { name: "Critical Security Updates" },
    update: {},
    create: {
      name: "Critical Security Updates",
      classifications: ["SecurityUpdates"],
      severities: ["Critical"],
      maxAgeDays: 30,
      autoDeploy: false, // We will enable this in Step 2
    },
  });

  // 11. P4 Maintenance Window
  await db.maintenanceWindow.upsert({
    where: { name: "All Systems - Daily Maintenance" }, // <-- FIX: Match the create name
    update: {},
    create: {
      name: "All Systems - Daily Maintenance",
      collectionId: allSystems.id,
      dayOfWeek: null, // Daily
      startHour: 0,    // 00:00 UTC
      durationMins: 1440, // 24 hours (always active for demo purposes)
    },
  });
  
  // Force updates to be synced for immediate demo
  await db.update.updateMany({ where: { synced: false }, data: { synced: true } });

  // 12. P5 Device Facts (Seed one device with a fault for later baseline demo)
  for (const d of await db.device.findMany({ take: 5 })) {
    await db.deviceFacts.upsert({
      where: { deviceId: d.id },
      update: {},
      create: {
        deviceId: d.id,
        firewallEnabled: d.name === "NT-WS-042" ? false : true, // Fault: firewall disabled
        bitlockerEnabled: true,
        localAdminsCount: d.name === "NT-WS-042" ? 3 : 1,
        lastFactScan: new Date(),
      },
    });
  }

    // 13. P5 Config Items & Baselines
  const firewallCI = await db.configItem.upsert({
    where: { name: "Windows Firewall Enabled" },
    update: {},
    create: {
      name: "Windows Firewall Enabled",
      description: "Checks if the local firewall is enabled.",
      rules: {
        create: {
          factField: "firewallEnabled",
          operator: "equals",
          expectedValue: true,
        },
      },
    },
  });

  const baseline = await db.baseline.upsert({
    where: { name: "Workstation Security Baseline" },
    update: {},
    create: {
      name: "Workstation Security Baseline",
      description: "Ensures basic security settings are applied.",
      evaluationIntervalMins: 1440,
      configItems: {
        create: { configItemId: firewallCI.id },
      },
    },
  });

  // Deploy to All Systems with remediation enabled
  const existingDeployment = await db.baselineDeployment.findFirst({
    where: { baselineId: baseline.id, collectionId: allSystems.id },
  });
  if (!existingDeployment) {
    await db.baselineDeployment.create({
      data: {
        baselineId: baseline.id,
        collectionId: allSystems.id,
        remediationEnabled: true,
      },
    });
  }

    // 14. P6 Boot Images, OS Images, and Task Sequence
  const bootImage = await db.bootImage.upsert({
    where: { name: "WinPE 10.0.22621.1" },
    update: {},
    create: { name: "WinPE 10.0.22621.1", version: "10.0.22621.1", sizeBytes: 500_000_000 },
  });

  const osImage = await db.osImage.upsert({
    where: { name: "Windows 11 Enterprise 24H2" },
    update: {},
    create: { name: "Windows 11 Enterprise 24H2", version: "10.0.26100", sizeBytes: 5_000_000_000 },
  });

  const ts = await db.taskSequence.upsert({
    where: { name: "Deploy Windows 11 Enterprise" },
    update: {},
    create: {
      name: "Deploy Windows 11 Enterprise",
      description: "Standard task sequence for deploying Windows 11 to new devices.",
      bootImageId: bootImage.id,
      osImageId: osImage.id,
      steps: {
        create: [
          { order: 0, stepType: "partition", name: "Partition Disk (UEFI)", continueOnError: false },
          { order: 1, stepType: "applyOs", name: "Apply Windows 11 Image", continueOnError: false },
          { order: 2, stepType: "applyDrivers", name: "Apply Network Drivers", continueOnError: true },
          { order: 3, stepType: "joinDomain", name: "Join novatide.local Domain", continueOnError: false },
          { order: 4, stepType: "installClient", name: "Install Configuration Manager Client", continueOnError: false },
        ],
      },
    },
  });

  // Deploy to "All Unknown Computers" collection (created in P2)
  const allUnknownComputers = await db.collection.findUnique({ where: { name: "All Unknown Computers" } });
  if (allUnknownComputers) {
    await db.taskSequenceDeployment.upsert({
      where: { taskSequenceId_collectionId: { taskSequenceId: ts.id, collectionId: allUnknownComputers.id } },
      update: {},
      create: {
        taskSequenceId: ts.id,
        collectionId: allUnknownComputers.id,
        pxePassword: null, // No password for demo
      },
    });
  }

    // 15. P7 Scenarios
  const scenarios = [
    {
      name: "App deployment stuck — content missing",
      description: "A new application was deployed but devices can't install it. Diagnose using the console and logs.",
      difficulty: "easy",
      category: "application",
      faultId: "content-not-distributed",
    },
    {
      name: "Device missing from collection",
      description: "A device should be in a collection based on its query rule, but it isn't. Find out why.",
      difficulty: "medium",
      category: "collection",
      faultId: "collection-limiting-excludes",
    },
    {
      name: "Updates deferred — no maintenance window",
      description: "Required updates on a device are not installing. The agent reports they are deferred.",
      difficulty: "medium",
      category: "update",
      faultId: "no-maintenance-window",
    },
  ];

  for (const s of scenarios) {
    await db.scenario.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }

    // 16. P7 Extended Scenarios
  const extendedScenarios = [
    {
      name: "Firewall disabled, remediation off",
      description: "A device is non-compliant for firewall settings, but the baseline isn't fixing it. Find out why.",
      difficulty: "medium",
      category: "compliance",
      faultId: "firewall-disabled",
    },
    {
      name: "Task sequence step always fails",
      description: "A new OS deployment is failing on the domain join step. Investigate smsts.log and the TS variables.",
      difficulty: "hard",
      category: "osd",
      faultId: "ts-step-fails",
    },
    {
      name: "Agent offline on a device",
      description: "A device is showing as inactive. Heartbeat discovery hasn't reported in days.",
      difficulty: "easy",
      category: "client",
      faultId: "agent-offline",
    },
  ];

  for (const s of extendedScenarios) {
    await db.scenario.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }

  // Ensure NT-WS-042 has firewall disabled for the compliance scenario
  const ws042 = await db.device.findFirst({ where: { name: "NT-WS-042" } });
  if (ws042) {
    await db.deviceFacts.upsert({
      where: { deviceId: ws042.id },
      update: { firewallEnabled: false },
      create: {
        deviceId: ws042.id,
        firewallEnabled: false,
        bitlockerEnabled: true,
        localAdminsCount: 2,
        lastFactScan: new Date(),
      },
    });
  }

  // Ensure NT-WS-030 is offline for the client scenario
  const ws030 = await db.device.findFirst({ where: { name: "NT-WS-030" } });
  if (ws030) {
    await db.device.update({
      where: { id: ws030.id },
      data: { agentOffline: true, clientState: "INACTIVE" },
    });
  }

  
  console.log("P7 Seed complete: 6 troubleshooting scenarios created.");
  console.log("P7 Seed complete: 3 troubleshooting scenarios created.");
  console.log("P6 Seed complete: Boot images, OS images, and task sequence created.");
  console.log("P5 Seed complete: Config Items and Baselines created and deployed.");
  console.log("P5 Seed complete: Device facts created (NT-WS-042 has firewall disabled).");
  console.log("P4 Seed complete: Update catalogue synced and maintenance window created.");
  console.log("P4 Seed complete: Update catalogue and default ADR created.");
  console.log("P3 fault fixtures: Missing Content, Requirement Not Met");
  console.log("P3 Seed complete: Notepad++ application, content, and deployment created.");
  console.log("P2 fault fixtures: P2 Fault - Limiting Excludes (targets NO_CLIENT device NT-WS-041)");
  console.log("P2 built-ins: All Desktop and Server Clients (query), All Unknown Computers (direct)");
  console.log(`Devices: ${await db.device.count()} (40 discovered, 10 undiscovered)`);
  console.log(`Devices: ${await db.device.count()} (40 discovered, 10 undiscovered)`);
  console.log(`Users: ${await db.user.count()}`);
  console.log("P1 Seed complete: Site systems, boundaries, and discovery methods created.");

}

main().finally(() => db.$disconnect());