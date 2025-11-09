const AWS = require('aws-sdk');
const cloudfront = new AWS.CloudFront();

exports.handler = async (event, context) => {
	try {
		const distributionId = process.env.CDN_ID;
		const invalidationPaths = { Quantity: 1, Items: ['/*'] };
		const invalidationBatch = {
			CallerReference: new Date().toISOString(),
			Paths: invalidationPaths,
		};

		const invalidationResponse = await cloudfront
			.createInvalidation({
				DistributionId: distributionId,
				InvalidationBatch: invalidationBatch,
			})
			.promise();

		console.log(
			'Invalidation created with ID:',
			invalidationResponse.Invalidation.Id
		);

		//add cloudflare invalidation (also add this on the github actions)

		return { statusCode: 200, body: 'Invalidation created successfully' };
	} catch (err) {
		console.error('Error creating invalidation:', err);
		return { statusCode: 500, body: 'Error creating invalidation' };
	}
};
