#!/usr/bin/env node

const cdk = require('aws-cdk-lib');
const { DoressaFEStack } = require('../lib/cdk-fe-stack');

const app = new cdk.App();

const projectname = app.node.tryGetContext('projectname');
const awsr = app.node.tryGetContext('awsr');
const accountid = app.node.tryGetContext('accountid');
const awsaccountid = app.node.tryGetContext('accountid');
const certificateArn = app.node.tryGetContext('certificateArn');
const hostedZoneId = app.node.tryGetContext('hostedZoneId'); // Optional

console.log('Context values:');
console.log('projectname:', projectname);
console.log('awsr:', awsr);
console.log('accountid:', accountid);
console.log('certificateArn:', certificateArn);
console.log('hostedZoneId:', hostedZoneId || '(not provided - Route 53 records will not be created)');

if (!certificateArn) {
	throw new Error('certificateArn context variable is required but was not provided');
}

new DoressaFEStack(app, `${projectname}`, {
	app: app,
	id: projectname,
	awsaccountid,
	certificateArn,
	hostedZoneId, // Optional - if provided, Route 53 records will be created
	env: {
		account: accountid,
		region: awsr,
	},
});

app.synth();
