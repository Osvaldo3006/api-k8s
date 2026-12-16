const request = require("supertest");
const bcrypt = require("bcryptjs");

jest.mock("../../src/repositories/userRepository");
jest.mock("../../src/repositories/productRepository");
jest.mock("../../src/repositories/imageRepository");
jest.mock("../../src/services/imageStorage");
jest.mock("@aws-sdk/client-s3");
const { S3Client } = require("@aws-sdk/client-s3");
const userRepository = require("../../src/repositories/userRepository");
const productRepository = require("../../src/repositories/productRepository");
const imageRepository = require("../../src/repositories/imageRepository");
const imageStorage = require("../../src/services/imageStorage");
const app = require("../../src/app");

// PNG signature followed by every byte value: any text re-encoding would alter it.
const binaryImage = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from(Array.from({ length: 256 }, (_, byte) => byte))
]);

test("a multipart upload reaches S3 byte for byte", async () => {
    userRepository.findByUsername.mockResolvedValue({ id: 1, password: bcrypt.hashSync("secret", 4) });
    productRepository.findById.mockResolvedValue({ id: 5, owner_user_id: 1 });
    imageStorage.uploadImage.mockResolvedValue("key/a.png");
    imageRepository.create.mockResolvedValue({ image_id: 9 });

    const response = await request(app)
        .post("/product/5/image")
        .set("Authorization", `Basic ${Buffer.from("jane@example.com:secret").toString("base64")}`)
        .attach("image", binaryImage, { filename: "a.png", contentType: "image/png" });

    expect(response.status).toBe(201);
    const uploaded = imageStorage.uploadImage.mock.calls[0][0];
    expect(uploaded.mimetype).toBe("image/png");
    expect(Buffer.compare(uploaded.data, binaryImage)).toBe(0);
});

describe("S3 client", () => {
    const { uploadImage } = jest.requireActual("../../src/services/imageStorage");
    const image = { name: "a.png", data: binaryImage };

    beforeEach(() => {
        S3Client.mockClear();
        process.env.REGION = "us-east-1";
    });

    afterEach(() => {
        delete process.env.REGION;
        delete process.env.S3_ENDPOINT;
    });

    test("uses AWS S3 in REGION when S3_ENDPOINT is unset", async () => {
        await uploadImage(image);

        expect(S3Client).toHaveBeenCalledWith({ region: "us-east-1" });
    });

    test("uses path-style requests against S3_ENDPOINT when it is set", async () => {
        process.env.S3_ENDPOINT = "http://seaweedfs-s3:8333";

        await uploadImage(image);

        expect(S3Client).toHaveBeenCalledWith({
            region: "us-east-1",
            endpoint: "http://seaweedfs-s3:8333",
            forcePathStyle: true
        });
    });
});
